import ChatRoom from "./components/ChatRoom";

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ conversationId: string }>, searchParams: Promise<{ m?: string }> }) {
  const { conversationId } = await params;
  return <ChatRoom key={conversationId} groupId={conversationId} focusId={Number((await searchParams).m) || undefined} />;
}
