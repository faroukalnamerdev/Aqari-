import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AiValuationService } from '../application/ai-valuation.service';
import {
  EstimateValuationDto,
  ValuationHistoryQueryDto,
  type ValuationEstimateOutput,
  type ValuationHistoryResponseDto,
  type ValuationStatusResponseDto,
} from '../application/dto/index';
import type { ValuationRecord } from '../domain/entities/index';

interface AuthenticatedRequest {
  user?: {
    id?: string;
    sub?: string;
    role?: string;
  };
}

function extractUserId(req: AuthenticatedRequest): string {
  const userId = req.user?.id ?? req.user?.sub;
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    throw new UnauthorizedException('Authenticated user identity is missing.');
  }
  return userId.trim();
}

/**
 * Presentation Layer (ai-valuation)
 * REST endpoints under /api/v1/ai-valuation protected by JwtAuthGuard.
 */
@Controller('ai-valuation')
@UseGuards(JwtAuthGuard)
export class AiValuationController {
  constructor(private readonly aiValuationService: AiValuationService) {}

  /**
   * GET /api/v1/ai-valuation/status
   * Reports whether an external AI valuation provider and history storage are connected.
   */
  @Get('status')
  getStatus(): ValuationStatusResponseDto {
    return this.aiValuationService.getStatus();
  }

  /**
   * POST /api/v1/ai-valuation/estimate
   * Requests an AI property valuation estimate (honestly flagged as UNCONFIGURED if no AI service exists).
   */
  @Post('estimate')
  @HttpCode(HttpStatus.CREATED)
  estimate(
    @Req() req: AuthenticatedRequest,
    @Body() dto: EstimateValuationDto,
  ): Promise<ValuationEstimateOutput> {
    const userId = extractUserId(req);
    return this.aiValuationService.estimate(userId, dto);
  }

  /**
   * GET /api/v1/ai-valuation/history
   * Returns paginated valuation history scoped strictly to the authenticated user.
   */
  @Get('history')
  getHistory(
    @Req() req: AuthenticatedRequest,
    @Query() query: ValuationHistoryQueryDto,
  ): Promise<ValuationHistoryResponseDto> {
    const userId = extractUserId(req);
    return this.aiValuationService.getHistory(userId, query);
  }

  /**
   * GET /api/v1/ai-valuation/history/:id
   * Returns a single valuation record belonging to the authenticated user.
   */
  @Get('history/:id')
  getById(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<ValuationRecord> {
    const userId = extractUserId(req);
    return this.aiValuationService.getById(userId, id);
  }
}
