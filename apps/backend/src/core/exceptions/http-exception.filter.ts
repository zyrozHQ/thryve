import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ApiProblemDetails } from '@shared-types';
import { Request, Response } from 'express';
import { RequestWithId } from '../middleware/request-id.middleware';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const problem = this.buildProblem(exception, status, request);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `[${problem.requestId ?? 'no-request-id'}] ${request.method} ${request.url} → ${status}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).type('application/problem+json').json(problem);
  }

  private buildProblem(exception: unknown, status: number, request: Request): ApiProblemDetails {
    const problem: ApiProblemDetails = {
      title: this.titleFor(status),
      status,
      detail: 'An unexpected server condition prevented the request from being fulfilled.',
      instance: request.url,
    };

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        problem.detail = body;
      } else if (body && typeof body === 'object') {
        const { message, error } = body as { message?: string | string[]; error?: string };
        if (error) problem.title = error;
        if (Array.isArray(message)) {
          problem.detail = message.join(', ');
          problem.errors = message.map((m) => ({ field: 'unknown', message: m }));
        } else if (message) {
          problem.detail = message;
        }
      }
    } else if (exception instanceof Error) {
      problem.detail = exception.message;
    }

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      problem.requestId = (request as RequestWithId).id;
    }

    return problem;
  }

  private titleFor(status: number): string {
    return HttpStatus[status]?.replace(/_/g, ' ') ?? 'Error';
  }
}
