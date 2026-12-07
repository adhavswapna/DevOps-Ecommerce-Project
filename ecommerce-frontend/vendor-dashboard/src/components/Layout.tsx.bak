import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

type VendorNotification = {
  type?: string;
  message?: string;
  productId?: string;
  productName?: string;
  status?: string;
  reason?: string;
  occurredAt?: string;
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<
    VendorNotification[]
  >([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);

  const userText = localStorage.getItem("vendorUser");

  let user: any = null;

  try {
    user = userText ? JSON.parse(userText) : null;
  } catch {
    user = null;
  }

  const userId = user?.userId || user?.id;

  useEffect(() => {
    if (!userId) return;

    const configuredUrl = import.meta.env.VITE_NOTIFICATION_WS_URL;
    const wsBase =
      configuredUrl ||
      `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.hostname}:8081/ws/notifications`;

    const url = new URL(wsBase);
    url.searchParams.set("userId", userId);

    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let stopped = false;

    const connect = () => {
      if (stopped) return;

      socket = new WebSocket(url.toString());

      socket.onopen = () => {
        setWsConnected(true);
        console.log("Vendor notification WebSocket connected");
      };

      socket.onmessage = (event) => {
        try {
          const notification = JSON.parse(
            event.data
          ) as VendorNotification;

          if (notification.type !== "PRODUCT") return;

          setNotifications((current) => [
            notification,
            ...current,
          ].slice(0, 30));

          setUnreadCount((count) => count + 1);

          window.dispatchEvent(
            new CustomEvent("product-notification", {
              detail: notification,
            })
          );
        } catch (error) {
          console.error(
            "Unable to process notification:",
            error
          );
        }
      };

      socket.onerror = (error) => {
        console.error("Notification WebSocket error:", error);
      };

      socket.onclose = () => {
        setWsConnected(false);

        if (!stopped) {
          reconnectTimer = window.setTimeout(
            connect,
            3000
          );
        }
      };
    };

    connect();

    return () => {
      stopped = true;

      if (reconnectTimer !== undefined) {
        window.clearTimeout(reconnectTimer);
      }

      socket?.close();
      setWsConnected(false);
    };
  }, [userId]);

  const logout = () => {
    localStorage.removeItem("vendorToken");
    localStorage.removeItem("vendorUser");

    navigate("/login");
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const openNotifications = () => {
    setShowNotifications((current) => !current);
    setUnreadCount(0);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "#f5f5f5",
      }}
    >
      <aside
        style={{
          width: "240px",
          background: "#111827",
          color: "white",
          padding: "24px",
          minHeight: "100vh",
          boxSizing: "border-box",
        }}
      >
        <h1
          style={{
            fontSize: "22px",
            fontWeight: "bold",
            marginBottom: "30px",
          }}
        >
          Vendor Panel
        </h1>

        <nav
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <Link
            to="/dashboard"
            style={{
              color: "white",
              textDecoration: "none",
              padding: "12px",
              borderRadius: "6px",
              background: isActive("/dashboard")
                ? "#374151"
                : "transparent",
            }}
          >
            Dashboard
          </Link>

          <Link
            to="/products"
            style={{
              color: "white",
              textDecoration: "none",
              padding: "12px",
              borderRadius: "6px",
              background: isActive("/products")
                ? "#374151"
                : "transparent",
            }}
          >
            Products
          </Link>

          <Link
            to="/orders"
            style={{
              color: "white",
              textDecoration: "none",
              padding: "12px",
              borderRadius: "6px",
              background: isActive("/orders")
                ? "#374151"
                : "transparent",
            }}
          >
            Orders
          </Link>

          <Link
            to="/analytics"
            style={{
              color: "white",
              textDecoration: "none",
              padding: "12px",
              borderRadius: "6px",
              background: isActive("/analytics")
                ? "#374151"
                : "transparent",
            }}
          >
            Analytics
          </Link>
        </nav>

        <div
          style={{
            marginTop: "40px",
            paddingTop: "20px",
            borderTop: "1px solid #374151",
          }}
        >
          <p
            style={{
              fontWeight: "bold",
              marginBottom: "5px",
            }}
          >
            {user?.name || "Vendor"}
          </p>

          <p
            style={{
              fontSize: "13px",
              color: "#d1d5db",
              wordBreak: "break-word",
            }}
          >
            {user?.email || ""}
          </p>

          <p
            style={{
              fontSize: "12px",
              color: "#9ca3af",
            }}
          >
            {user?.role || "VENDOR"}
          </p>

          <button
            onClick={logout}
            style={{
              marginTop: "15px",
              width: "100%",
              padding: "10px",
              background: "#dc2626",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>
      </aside>

      <main
        style={{
          flex: 1,
          padding: "30px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            marginBottom: "20px",
            position: "relative",
          }}
        >
          <span
            style={{
              fontSize: "12px",
              color: wsConnected ? "#15803d" : "#b45309",
              marginRight: "15px",
            }}
          >
            {wsConnected
              ? "Live notifications connected"
              : "Connecting notifications..."}
          </span>

          <button
            onClick={openNotifications}
            aria-label="Notifications"
            style={{
              position: "relative",
              padding: "10px 16px",
              background: "white",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "18px",
            }}
          >
            🔔
            {unreadCount > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-8px",
                  right: "-8px",
                  background: "#dc2626",
                  color: "white",
                  borderRadius: "50%",
                  minWidth: "20px",
                  height: "20px",
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              style={{
                position: "absolute",
                top: "48px",
                right: 0,
                width: "340px",
                maxWidth: "calc(100vw - 300px)",
                maxHeight: "400px",
                overflowY: "auto",
                background: "white",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                zIndex: 1000,
              }}
            >
              <div
                style={{
                  padding: "14px",
                  borderBottom: "1px solid #e5e7eb",
                  fontWeight: "bold",
                }}
              >
                Product Notifications
              </div>

              {notifications.length === 0 ? (
                <p
                  style={{
                    padding: "16px",
                    color: "#6b7280",
                  }}
                >
                  No new notifications.
                </p>
              ) : (
                notifications.map((notification, index) => (
                  <div
                    key={`${notification.productId || "product"}-${notification.occurredAt || index}-${index}`}
                    style={{
                      padding: "14px",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    <p style={{ margin: "0 0 6px" }}>
                      {notification.message ||
                        "Your product status has changed."}
                    </p>

                    {notification.reason && (
                      <p
                        style={{
                          margin: "0 0 6px",
                          color: "#b91c1c",
                          fontSize: "13px",
                        }}
                      >
                        Reason: {notification.reason}
                      </p>
                    )}

                    {notification.occurredAt && (
                      <small style={{ color: "#6b7280" }}>
                        {new Date(
                          notification.occurredAt
                        ).toLocaleString()}
                      </small>
                    )}
                  </div>
                ))
              )}

              <button
                onClick={() => setNotifications([])}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "none",
                  background: "#f9fafb",
                  cursor: "pointer",
                }}
              >
                Clear notifications
              </button>
            </div>
          )}
        </div>

        {children}
      </main>
    </div>
  );
}
