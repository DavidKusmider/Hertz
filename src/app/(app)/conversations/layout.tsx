import ConversationList from "./components/ConversationList";

export default function ConversationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ConversationList />
      {children}
    </>
  );
}
