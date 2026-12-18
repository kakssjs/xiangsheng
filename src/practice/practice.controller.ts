import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Render,
} from '@nestjs/common';
import { buildTrainer, STAGES, type Stage } from '../common/guankou.js';
import { GUANKOU_MESSAGES } from '../common/guankou-text.js';
import { ContentService } from '../content/content.service.js';
import { RAOKOULING_DRILLS } from './raokouling.js';
import { QUIZ_TOPICS } from './quiz.js';

/** What the page calls each stage. */
const STAGE_LABELS = {
  read: '通读',
  hide30: '遮住三成',
  hide60: '遮住六成',
  'first-char': '首字提示',
  recall: '默写',
  speed: '限时速度',
} satisfies Record<Stage, string>;

@Controller('practice')
export class PracticeController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Render('pages/practice')
  hub() {
    // Each piece links to the lesson whose demo it is practised against.
    return {
      topics: QUIZ_TOPICS,
      drillCount: RAOKOULING_DRILLS.length,
      pieces: this.content.listPieces().map((piece) => ({
        ...piece,
        sourceTitle:
          this.content.getLesson(piece.source.course, piece.source.lesson)
            ?.lesson.title ?? '',
      })),
    };
  }

  @Get('raokouling')
  @Render('pages/raokouling')
  raokouling() {
    return { drills: RAOKOULING_DRILLS };
  }

  @Get('guankou/:piece')
  @Render('pages/guankou')
  piece(@Param('piece') slug: string) {
    const piece = this.content.getPiece(slug);
    if (!piece) {
      throw new NotFoundException();
    }
    const { timing } = piece;
    // source.lines are 1-based indexes into the lesson's script: the demo lines this piece is.
    const spans = piece.source.lines.map((line) => timing.lines[line - 1]);
    const trainer = buildTrainer(
      spans,
      timing.beats
        .filter((beat) => beat.kind === 'breath')
        .map((beat) => beat.at),
    );
    return {
      piece,
      trainer,
      stages: STAGES.map((id) => ({ id, label: STAGE_LABELS[id] })),
      demoCpm: Math.round(trainer.pace.cpm),
      messages: GUANKOU_MESSAGES,
    };
  }
}
