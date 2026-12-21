import ChatRoom from "./components/ChatRoom";

export default function ConversationPage({ params, searchParams }: { params: { conversationId: string }, searchParams: { m?: string } }) {
  return <ChatRoom key={params.conversationId} groupId={params.conversationId} focusId={Number(searchParams.m) || undefined} />;
}
