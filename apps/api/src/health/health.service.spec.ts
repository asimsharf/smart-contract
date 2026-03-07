import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HealthService } from './health.service';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthService', () => {
  let service: HealthService;

  const mockPrisma = {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
  };

  const mockConfig = {
    get: jest.fn((key: string, defaultValue?: string) => {
      if (key === 'redis.url' || key === 'REDIS_URL') return 'redis://localhost:6379';
      if (key === 'blockchain.rpcUrl' || key === 'RPC_URL') return null;
      return defaultValue;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('checkDatabase', () => {
    it('should return ok when query succeeds', async () => {
      const result = await service.checkDatabase();
      expect(result).toBe('ok');
      expect(mockPrisma.$queryRaw).toHaveBeenCalled();
    });

    it('should return error when query fails', async () => {
      mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('DB error'));
      const result = await service.checkDatabase();
      expect(result).toBe('error');
    });
  });
});
