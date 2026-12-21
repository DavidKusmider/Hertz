import { usePathname } from "next/navigation";
import { HiChat } from 'react-icons/hi';
import { HiArrowLeftOnRectangle, HiUsers } from 'react-icons/hi2';
import { IoIosNotifications } from "react-icons/io";

const useRoutes = () => {
  const pathname = usePathname() ?? '';

  return [
    { label: 'Chat', href: '/conversations', icon: HiChat, active: pathname.startsWith('/conversations') },
    { label: 'Friends', href: '/friends', icon: HiUsers, active: pathname === '/friends' },
    { label: 'Notifications', href: '/notifications', icon: IoIosNotifications, active: pathname === '/notifications' },
    { label: 'Logout', href: '/auth/logout', icon: HiArrowLeftOnRectangle, post: true },
  ];
};

export default useRoutes;
