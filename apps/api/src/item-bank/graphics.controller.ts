import {
  Controller,
  Get,
  Post,
  UseGuards,
  Body,
  Param,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  Header,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  IsString,
  Length,
  IsIn,
  IsInt,
  Max,
  Min,
  IsBoolean,
} from 'class-validator';
import { randomUUID } from 'node:crypto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RequestUser } from '../auth/request-user.type';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { normalizeGraphic, putGraphic, readGraphic } from './graphic-storage';
import { pattern, kinds } from './visual-patterns';
class Upload {
  @IsString() @Length(1, 100) name!: string;
  @IsString() @Length(1, 500) description!: string;
}
class Pattern {
  @IsIn(kinds) kind!: string;
  @IsInt() @Min(0) @Max(11) variant!: number;
}
class Archive {
  @IsBoolean() archived!: boolean;
}
@Controller('item-bank/graphics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PLATFORM_ADMIN')
export class GraphicsController {
  constructor(
    private db: PrismaService,
    private audit: AuditService,
  ) {}
  @Get('library')
  async list(
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('archived') archived = 'false',
  ) {
    const n = Number(page);
    if (
      !Number.isSafeInteger(n) ||
      n < 1 ||
      n > 100000 ||
      (search !== undefined && typeof search !== 'string')
    )
      throw new BadRequestException();
    const where = {
      archivedAt: archived === 'true' ? { not: null } : null,
      name: { contains: search?.trim() || '', mode: 'insensitive' as const },
    };
    const [rows, total] = await this.db.$transaction([
      this.db.assessmentGraphic.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (n - 1) * 8,
        take: 8,
        omit: { createdBy: true },
      }),
      this.db.assessmentGraphic.count({ where }),
    ]);
    return { rows, total };
  }
  @Get(':id/image')
  @Header('Cache-Control', 'private, no-store')
  async image(@Param('id', ParseUUIDPipe) id: string) {
    if (!(await this.db.assessmentGraphic.findUnique({ where: { id } })))
      throw new NotFoundException();
    return { uri: await readGraphic(id) };
  }
  private async prepare(
    input: Upload,
    buffer: Buffer,
    actor: string,
    category = 'Upload',
  ) {
    const { data, info } = await normalizeGraphic(
      buffer,
      category !== 'Upload',
    );
    const id = randomUUID();
    await putGraphic(id, data);
    return {
      id,
      name: input.name.trim(),
      description: input.description.trim(),
      category,
      width: info.width,
      height: info.height,
      createdBy: actor,
    };
  }
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        files: 1,
        fileSize: 5 * 1024 * 1024,
        fields: 2,
        fieldSize: 2048,
      },
    }),
  )
  async upload(
    @Body() input: Upload,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @CurrentUser() actor: RequestUser,
  ) {
    if (!file?.buffer || !input.name.trim() || !input.description.trim())
      throw new BadRequestException('Provide an image, title and description.');
    const data = await this.prepare(input, file.buffer, actor.id);
    const row = await this.db.assessmentGraphic.create({ data });
    await this.audit.record({
      action: 'GRAPHIC_UPLOADED',
      entityType: 'AssessmentGraphic',
      entityId: row.id,
      userId: actor.id,
    });
    return row;
  }
  @Post('patterns')
  async generate(@Body() input: Pattern, @CurrentUser() actor: RequestUser) {
    const { kind, variant } = input;
    const design = pattern(kind, variant);
    const assets = await Promise.all(
      [design.diagram, ...design.answers].map((part, i) =>
        this.prepare(
          {
            name: kind + ' ' + (variant + 1) + (i ? ' / ' + 'ABCD'[i - 1] : ''),
            description: part.description,
          },
          part.buffer,
          actor.id,
          kind,
        ),
      ),
    );
    await this.db.assessmentGraphic.createMany({ data: assets });
    await this.audit.record({
      action: 'GRAPHIC_PATTERN_CREATED',
      entityType: 'AssessmentGraphic',
      entityId: assets[0]!.id,
      userId: actor.id,
      metadata: { kind, variant },
    });
    return {
      prompt: design.prompt,
      correctAnswer: design.correctAnswer,
      itemRationale: design.rationale,
      domain: kind === 'Rotation' ? 'SPATIAL_REASONING' : 'ABSTRACT_REASONING',
      diagram: assets[0],
      answers: assets.slice(1),
    };
  }
  @Post(':id/archive')
  async archive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: Archive,
    @CurrentUser() actor: RequestUser,
  ) {
    const row = await this.db.assessmentGraphic.update({
      where: { id },
      data: { archivedAt: input.archived ? new Date() : null },
    });
    await this.audit.record({
      action: input.archived ? 'GRAPHIC_ARCHIVED' : 'GRAPHIC_RESTORED',
      entityType: 'AssessmentGraphic',
      entityId: id,
      userId: actor.id,
    });
    return row;
  }
}
