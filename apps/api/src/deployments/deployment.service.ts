/**
 * ChainLaunch API — Deployment Service
 * Orchestrates token + sale contract deployment and DB linking.
 */

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { ethers } from 'ethers';
import * as path from 'path';
import * as fs from 'fs';

export interface DeployParams {
  projectId: string;
  tokenName: string;
  tokenSymbol: string;
  rate: string; // tokens per 1 ETH (e.g. "1000")
  softCap: string; // ETH (e.g. "1")
  hardCap: string; // ETH (e.g. "100")
  startTime: number; // unix seconds
  endTime: number; // unix seconds
}

export interface DeployResult {
  projectId: string;
  chainId: number;
  tokenAddress: string;
  saleAddress: string;
  deployerAddress: string;
  tokenTxHash?: string;
  saleTxHash?: string;
  deployedBlock?: bigint;
}

@Injectable()
export class DeploymentService {
  private readonly logger = new Logger(DeploymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private getArtifactsPath(): string {
    const envPath = this.config.get<string>('CONTRACTS_ARTIFACTS_PATH');
    if (envPath) return envPath;

    const possiblePaths = [
      path.join(process.cwd(), '..', 'packages', 'contracts', 'artifacts'),
      path.join(process.cwd(), '..', '..', 'packages', 'contracts', 'artifacts'),
      path.join(__dirname, '..', '..', '..', '..', 'packages', 'contracts', 'artifacts'),
    ];

    for (const p of possiblePaths) {
      const resolved = path.resolve(p);
      const tokenPath = path.join(resolved, 'contracts', 'ChainLaunchToken.sol', 'ChainLaunchToken.json');
      if (fs.existsSync(tokenPath)) return resolved;
    }

    throw new BadRequestException(
      'Contract artifacts not found. Set CONTRACTS_ARTIFACTS_PATH or run from monorepo root.',
    );
  }

  private loadArtifact(name: 'ChainLaunchToken' | 'ChainLaunchSale') {
    const base = this.getArtifactsPath();
    const fileName = name === 'ChainLaunchToken'
      ? 'ChainLaunchToken.json'
      : 'ChainLaunchSale.json';
    const dir = name === 'ChainLaunchToken'
      ? 'ChainLaunchToken.sol'
      : 'ChainLaunchSale.sol';
    const artifactPath = path.join(base, 'contracts', dir, fileName);
    const content = fs.readFileSync(artifactPath, 'utf-8');
    return JSON.parse(content);
  }

  async deploy(params: DeployParams): Promise<DeployResult> {
    const project = await this.prisma.project.findFirst({
      where: { id: params.projectId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const existingDeployment = await this.prisma.projectDeployment.findUnique({
      where: { projectId: params.projectId },
    });
    if (existingDeployment) {
      throw new BadRequestException(
        `Project already has deployed contracts. Use relink to update addresses.`,
      );
    }

    const rpcUrl = this.config.get<string>('blockchain.rpcUrl') ?? this.config.get<string>('RPC_URL', 'http://127.0.0.1:8545');
    const privateKey = this.config.get<string>('DEPLOYER_PRIVATE_KEY');
    if (!privateKey) {
      throw new BadRequestException('DEPLOYER_PRIVATE_KEY is not configured');
    }

    const chainId = this.config.get<number>('blockchain.chainId') ?? this.config.get<number>('CHAIN_ID', 31337);
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    const rateWei = ethers.parseEther(params.rate);
    const softCapWei = ethers.parseEther(params.softCap);
    const hardCapWei = ethers.parseEther(params.hardCap);

    const tokenArtifact = this.loadArtifact('ChainLaunchToken');
    const saleArtifact = this.loadArtifact('ChainLaunchSale');

    const TokenFactory = new ethers.ContractFactory(
      tokenArtifact.abi,
      tokenArtifact.bytecode,
      wallet,
    );
    const SaleFactory = new ethers.ContractFactory(
      saleArtifact.abi,
      saleArtifact.bytecode,
      wallet,
    );

    this.logger.log(`Deploying token for project ${params.projectId}`);
    const token = await TokenFactory.deploy(params.tokenName, params.tokenSymbol);
    const tokenReceipt = await token.deploymentTransaction()?.wait();
    const tokenAddress = await token.getAddress();

    this.logger.log(`Token deployed at ${tokenAddress}`);

    this.logger.log(`Deploying sale for project ${params.projectId}`);
    const sale = await SaleFactory.deploy(
      tokenAddress,
      rateWei,
      params.startTime,
      params.endTime,
      softCapWei,
      hardCapWei,
    );
    const saleReceipt = await sale.deploymentTransaction()?.wait();
    const saleAddress = await sale.getAddress();

    this.logger.log(`Sale deployed at ${saleAddress}`);

    const tokenContract = token as ethers.Contract & {
      setSaleContract: (addr: string) => Promise<ethers.TransactionResponse>;
      transferOwnership: (addr: string) => Promise<ethers.TransactionResponse>;
    };
    await (await tokenContract.setSaleContract(saleAddress)).wait();
    await (await tokenContract.transferOwnership(saleAddress)).wait();

    const result: DeployResult = {
      projectId: params.projectId,
      chainId,
      tokenAddress,
      saleAddress,
      deployerAddress: wallet.address,
      tokenTxHash: tokenReceipt?.hash,
      saleTxHash: saleReceipt?.hash,
      deployedBlock: saleReceipt?.blockNumber ? BigInt(saleReceipt.blockNumber) : undefined,
    };

    await this.linkProject(params.projectId, result);
    return result;
  }

  async linkProject(projectId: string, result: DeployResult): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.project.update({
        where: { id: projectId },
        data: {
          contractAddress: result.saleAddress,
          tokenAddress: result.tokenAddress,
          chainId: result.chainId,
        },
      }),
      this.prisma.projectDeployment.upsert({
        where: { projectId },
        create: {
          projectId,
          chainId: result.chainId,
          tokenAddress: result.tokenAddress,
          saleAddress: result.saleAddress,
          deployerAddress: result.deployerAddress,
          tokenTxHash: result.tokenTxHash ?? null,
          saleTxHash: result.saleTxHash ?? null,
          deployedBlock: result.deployedBlock ?? null,
        },
        update: {
          chainId: result.chainId,
          tokenAddress: result.tokenAddress,
          saleAddress: result.saleAddress,
          deployerAddress: result.deployerAddress,
          tokenTxHash: result.tokenTxHash ?? undefined,
          saleTxHash: result.saleTxHash ?? undefined,
          deployedBlock: result.deployedBlock ?? undefined,
        },
      }),
    ]);
  }

  async relink(
    projectId: string,
    tokenAddress: string,
    saleAddress: string,
  ): Promise<DeployResult> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const rpcUrl = this.config.get<string>('blockchain.rpcUrl') ?? this.config.get<string>('RPC_URL', 'http://127.0.0.1:8545');
    const chainId = project.chainId;
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    const saleArtifact = this.loadArtifact('ChainLaunchSale');
    const saleContract = new ethers.Contract(saleAddress, saleArtifact.abi, provider);

    const tokenAddr = await saleContract.token();
    if (tokenAddr.toLowerCase() !== tokenAddress.toLowerCase()) {
      throw new BadRequestException(
        'Token address does not match sale contract token reference',
      );
    }

    const result: DeployResult = {
      projectId,
      chainId,
      tokenAddress,
      saleAddress,
      deployerAddress: '',
    };

    await this.linkProject(projectId, result);
    return result;
  }

  async getDeployment(projectId: string) {
    const deployment = await this.prisma.projectDeployment.findUnique({
      where: { projectId },
      include: { project: { select: { title: true, slug: true } } },
    });
    if (!deployment) return null;
    return {
      ...deployment,
      deployedBlock: deployment.deployedBlock?.toString(),
    };
  }
}
