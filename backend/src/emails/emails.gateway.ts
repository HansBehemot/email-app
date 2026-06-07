import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: { origin: 'http://localhost:3000' } })
export class EmailsGateway {
  @WebSocketServer()
  server: Server;

  emitStatusUpdate(emailId: number, status: string, userId: string) {
    this.server.emit('email:updated', { emailId, status, userId });
  }
}
