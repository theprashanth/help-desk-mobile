import { io, Socket } from 'socket.io-client';
import { addMessage, getState, patchConversation, removeConversation, setState, upsertConversation } from './store';
import { alertIncoming } from './alerts';
import type { Conversation, Message } from './types';

let socket: Socket | null = null;
/** The conversation currently on screen (no alert for it, and it's marked seen). */
export let viewingConversationId: string | null = null;
export const setViewingConversation = (id: string | null) => { viewingConversationId = id; };

const SPOKEN_EXCLUDED = ['event', 'customer_event', 'csat_request', 'auto_reply', 'merged_indicator'];

export function connectSocket() {
  disconnectSocket();
  const { server } = getState();
  const s = io(server, { transports: ['websocket'], reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 10000 });
  socket = s;

  s.on('connect', () => {
    const { agent, token } = getState();
    if (agent && token) s.emit('agent:login', { agentId: agent.id, name: agent.name, token });
    setState({ socketConnected: true });
  });
  s.on('disconnect', () => setState({ socketConnected: false }));

  s.on('message:new', (m: Message) => {
    addMessage(m);
    const spoken = !m.isInternalNote && (m.sender.type === 'customer' || m.sender.type === 'agent') && !SPOKEN_EXCLUDED.includes(m.metadata?.type);
    if (spoken) patchConversation(m.conversationId, { lastMessageFrom: m.sender.type === 'customer' ? 'customer' : 'team', lastMessageAt: m.createdAt, lastMessageBy: { id: m.sender.id, name: m.sender.name } });
    const botTap = m.metadata?.type === 'bot_choice' && !m.metadata?.handoff;
    if (m.sender.type === 'customer' && !m.isInternalNote && !botTap && viewingConversationId !== m.conversationId) alertIncoming();
  });
  s.on('message:update', (m: Message) => addMessage(m));
  s.on('message:deleted', (a: string | { messageId: string; conversationId: string }, b?: string) => {
    const messageId = typeof a === 'string' ? a : a.messageId;
    const conversationId = typeof a === 'string' ? b! : a.conversationId;
    setState(st => (st.messages[conversationId] ? { messages: { ...st.messages, [conversationId]: st.messages[conversationId].filter(x => x.id !== messageId) } } : {}));
  });
  s.on('conversation:new', (c: Conversation) => upsertConversation(c));
  s.on('conversation:update', (c: Conversation) => upsertConversation(c));
  s.on('conversation:deleted', (id: string) => removeConversation(id));
}

export function disconnectSocket() {
  if (socket) { socket.removeAllListeners(); socket.disconnect(); socket = null; }
  setState({ socketConnected: false });
}

export const getSocket = () => socket;
