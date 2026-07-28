import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Agency, UserRole } from '@prisma/client';
import { Response } from 'express';
import { PublicUser } from '../auth/auth.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  agentsReportToCsv,
  delinquencyReportToCsv,
  incomeReportToCsv,
  occupancyReportToCsv,
} from './agency-reports.csv';
import {
  AgencyDashboard,
  AgencyService,
  AgentPerformance,
  DelinquencyItem,
  IncomeReport,
  OccupancyReport,
} from './agency.service';
import { CreateAgencyDto } from './dto/create-agency.dto';
import { IncomeReportQueryDto } from './dto/income-report-query.dto';
import { InviteAgentDto } from './dto/invite-agent.dto';
import { ReportFormatQueryDto } from './dto/report-format-query.dto';
import { UpdateAgencyDto } from './dto/update-agency.dto';
import { UpdateAgentStatusDto } from './dto/update-agent-status.dto';

@Controller('agency')
export class AgencyController {
  constructor(private readonly agencyService: AgencyService) {}

  @Roles(UserRole.AGENCY_ADMIN)
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAgencyDto,
  ): Promise<Agency> {
    return this.agencyService.create(user, dto);
  }

  @Roles(UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Get()
  async findOwn(@CurrentUser() user: AuthenticatedUser): Promise<Agency> {
    return this.agencyService.findOwn(user);
  }

  @Roles(UserRole.AGENCY_ADMIN)
  @Patch()
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAgencyDto,
  ): Promise<Agency> {
    return this.agencyService.update(user, dto);
  }

  @Roles(UserRole.AGENCY_ADMIN)
  @HttpCode(HttpStatus.OK)
  @Post('invite-agent')
  async inviteAgent(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InviteAgentDto,
  ): Promise<PublicUser> {
    return this.agencyService.inviteAgent(user, dto);
  }

  @Roles(UserRole.AGENCY_ADMIN)
  @Get('agents')
  async listAgents(@CurrentUser() user: AuthenticatedUser): Promise<PublicUser[]> {
    return this.agencyService.listAgents(user);
  }

  @Roles(UserRole.AGENCY_ADMIN)
  @Patch('agents/:agentId')
  async updateAgentStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('agentId') agentId: string,
    @Body() dto: UpdateAgentStatusDto,
  ): Promise<PublicUser> {
    return this.agencyService.updateAgentStatus(user, agentId, dto);
  }

  @Roles(UserRole.AGENCY_ADMIN)
  @Delete('agents/:agentId')
  async removeAgent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('agentId') agentId: string,
  ): Promise<PublicUser> {
    return this.agencyService.removeAgent(user, agentId);
  }

  /**
   * GET /api/agency/dashboard — [AGENCY_ADMIN, AGENT]. El AGENT recibe el
   * mismo shape de respuesta con el scope restringido a sus propios
   * inmuebles asignados (ver `AgencyService.getDashboard`).
   */
  @Roles(UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Get('dashboard')
  async dashboard(@CurrentUser() user: AuthenticatedUser): Promise<AgencyDashboard> {
    return this.agencyService.getDashboard(user);
  }

  /** GET /api/agency/reports/income — [AGENCY_ADMIN] serie mensual de ingresos/pendiente/mora. */
  @Roles(UserRole.AGENCY_ADMIN)
  @Get('reports/income')
  async incomeReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IncomeReportQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const report = await this.agencyService.getIncomeReport(user, query);
    this.sendReport(res, report, query.format, incomeReportToCsv(report), 'ingresos');
  }

  /** GET /api/agency/reports/occupancy — [AGENCY_ADMIN] ocupación total y por ciudad/tipo. */
  @Roles(UserRole.AGENCY_ADMIN)
  @Get('reports/occupancy')
  async occupancyReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFormatQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const report = await this.agencyService.getOccupancyReport(user);
    this.sendReport(res, report, query.format, occupancyReportToCsv(report), 'ocupacion');
  }

  /** GET /api/agency/reports/delinquency — [AGENCY_ADMIN] mora por inmueble, ordenada por monto desc. */
  @Roles(UserRole.AGENCY_ADMIN)
  @Get('reports/delinquency')
  async delinquencyReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFormatQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const report = await this.agencyService.getDelinquencyReport(user);
    this.sendReport(res, report, query.format, delinquencyReportToCsv(report), 'mora');
  }

  /** GET /api/agency/reports/agents — [AGENCY_ADMIN] rendimiento por agente. */
  @Roles(UserRole.AGENCY_ADMIN)
  @Get('reports/agents')
  async agentsReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFormatQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const report = await this.agencyService.getAgentsReport(user);
    this.sendReport(res, report, query.format, agentsReportToCsv(report), 'agentes');
  }

  /**
   * Envía la respuesta de un reporte en JSON (envuelto por
   * `ResponseInterceptor`, comportamiento normal) o en CSV crudo si
   * `format=csv` (sección 10, Bloque 13, punto 7). Al usar `@Res()` sin
   * `passthrough`, Nest delega la respuesta HTTP por completo a este
   * método — el `ResponseInterceptor` global no la envuelve.
   */
  private sendReport(
    res: Response,
    report: IncomeReport | OccupancyReport | DelinquencyItem[] | AgentPerformance[],
    format: 'csv' | undefined,
    csv: string,
    fileName: string,
  ): void {
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="reporte-${fileName}.csv"`);
      res.status(HttpStatus.OK).send(csv);
      return;
    }

    res.status(HttpStatus.OK).json({ success: true, data: report, message: 'ok' });
  }
}
