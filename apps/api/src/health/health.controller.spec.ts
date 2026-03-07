import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;

  const mockHealthService = {
    getReadiness: jest.fn().mockResolvedValue({
      database: 'ok',
      redis: 'ok',
      rpc: 'ok',
      timestamp: '2026-01-01T00:00:00.000Z',
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthService,
          useValue: mockHealthService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    healthService = module.get<HealthService>(HealthService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('liveness', () => {
    it('should return live status', () => {
      const result = controller.liveness();
      expect(result.success).toBe(true);
      expect(result.message).toBe('OK');
      expect(result.data.status).toBe('live');
      expect(result.data.timestamp).toBeDefined();
    });
  });

  describe('readiness', () => {
    it('should return ready when db and redis ok', async () => {
      mockHealthService.getReadiness.mockResolvedValue({
        database: 'ok',
        redis: 'ok',
        rpc: 'ok',
        timestamp: '2026-01-01T00:00:00.000Z',
      });
      const result = await controller.readiness();
      expect(result.success).toBe(true);
      expect(result.message).toBe('Ready');
      expect(result.data.database).toBe('ok');
      expect(result.data.redis).toBe('ok');
    });

    it('should return not ready when db fails', async () => {
      mockHealthService.getReadiness.mockResolvedValue({
        database: 'error',
        redis: 'ok',
        rpc: 'ok',
        timestamp: '2026-01-01T00:00:00.000Z',
      });
      const result = await controller.readiness();
      expect(result.success).toBe(false);
      expect(result.message).toBe('Not ready');
    });
  });
});
