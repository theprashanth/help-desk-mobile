// Shapes used by the help-desk server (subset of help-desk/shared/src/types.ts).
export type Priority = 'none' | 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus = 'open' | 'waiting' | 'resolved' | 'closed' | 'archived' | 'merged';

export interface Agent {
  id: string; email: string; name: string; avatar?: string; role: 'admin' | 'support_agent' | 'light';
  status?: 'online' | 'offline'; away?: boolean; jobTitle?: string;
}

export interface CustomerSession {
  country?: string; browser?: string; os?: string; device?: string; ip?: string; currentPage?: string;
  firstSeen?: string; lastSeen?: string; totalConversations?: number; timezone?: string; sessionDuration?: number;
}

export interface Customer {
  id: string; externalId?: string; name: string; email?: string; phone?: string;
  session: CustomerSession; tags: string[]; notes?: string[]; blocked?: boolean; companyId?: string;
  attributes?: Record<string, string | number | boolean>;
}

export interface Attachment { name: string; url: string; type: 'image' | 'pdf' | 'file'; size?: number }

export interface Message {
  id: string; conversationId: string;
  sender: { type: 'customer' | 'agent' | 'system'; id: string; name: string; avatar?: string };
  content: string; attachments?: Attachment[]; isInternalNote: boolean; seen: boolean; seenAt?: string;
  delivered?: boolean; createdAt: string; metadata?: any;
  /** Local only: optimistic message still on its way / failed */
  pending?: boolean; failed?: boolean;
}

export interface Conversation {
  id: string; ticketNumber: string; customer: Customer; assignedAgentId?: string; status: TicketStatus;
  priority?: Priority; starred?: boolean; lastMessageSnippet?: string; unreadCountAgent: number; snoozedUntil?: string | null; reopenedAt?: string | null;
  kind?: 'conversation' | 'ticket' | 'issue'; title?: string; createdByAgentId?: string;
  lastMessageFrom?: 'customer' | 'team'; lastMessageAt?: string; lastMessageBy?: { id: string; name: string }; teamId?: string; aiAgent?: { state: string }; mergedInto?: unknown;
  channel?: 'messenger' | 'email'; tags?: string[]; createdAt: string; updatedAt: string;
}

export interface Team { id: string; name: string; emoji?: string; memberIds: string[] }

export interface SnoozePreset { kind: 'hours' | 'days' | 'tomorrow' | 'next-week' | 'next-month'; amount?: number; label?: string }

export interface Company { id: string; name: string; website?: string; plan?: string; size?: number }

export interface ContactRow {
  id: string; name: string; email?: string; phone?: string; externalId?: string; companyName?: string;
  tags: string[]; country?: string; firstSeen?: string; lastSeen?: string; conversations: number; openConversations: number;
}

export interface ContactDetail {
  customer: Customer; company: Company | null;
  conversations: { id: string; ticketNumber: string; kind: string; title?: string; status: TicketStatus; snippet?: string; createdAt: string; updatedAt: string }[];
  pageViews: { url: string; at: string }[];
}
