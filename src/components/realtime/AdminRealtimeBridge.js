import { useEffect, useState } from "react";
import Toast from "../common/Toast";
import { useAdminNotifications } from "../../context/AdminNotificationContext";

const AdminRealtimeBridge = () => {
  const { latestNotification } = useAdminNotifications();
  const [toast, setToast] = useState(null);
  useEffect(() => {
    setToast(latestNotification ? { type: "info", message: latestNotification.message } : null);
  }, [latestNotification]);
  return toast ? <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} /> : null;
};
export default AdminRealtimeBridge;
