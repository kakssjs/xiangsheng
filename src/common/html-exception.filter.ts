import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';

const TITLES: Record<number, string> = {
  404: '页面不存在',
  500: '服务器出错了',
};

/**
 * Browsers (requests that accept text/html) get the site's error page; every other
 * client (fetch calls, monitors, tests) gets JSON. Unexpected errors are logged.
 */
@Catch()
export class HtmlExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HtmlExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      this.logger.error(
        exception instanceof Error
          ? (exception.stack ?? exception.message)
          : String(exception),
      );
    }

    if (!(request.headers.accept ?? '').includes('text/html')) {
      response
        .status(status)
        .json(
          exception instanceof HttpException
            ? exception.getResponse()
            : { statusCode: status, message: 'Internal server error' },
        );
      return;
    }

    const title = TITLES[status] ?? (status >= 500 ? TITLES[500] : '请求有误');
    response
      .status(status)
      .render(
        'pages/error',
        { status, title },
        (error: Error | null, html: string) => {
          if (error) {
            this.logger.error(`Error page failed to render: ${error.message}`);
            response.type('text/plain').send(`${status} ${title}`);
            return;
          }
          response.send(html);
        },
      );
  }
}
