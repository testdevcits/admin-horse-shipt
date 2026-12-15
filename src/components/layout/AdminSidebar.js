import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation, matchPath } from "react-router-dom";
import axios from "axios";
import { LuArrowLeftFromLine, LuArrowRightFromLine } from "react-icons/lu";
import { CiCircleQuestion } from "react-icons/ci";
import { RiArrowDropUpLine, RiArrowDropDownLine } from "react-icons/ri";
import { FiMoon, FiSun } from "react-icons/fi";
import {
  BookOpen,
  Bell,
  CreditCard,
  Home,
  Leaf,
  Mail,
  MessageSquareText,
  ShieldCheck,
  Truck,
  UserCircle,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { hasAdminPermission } from "../../config/adminPermissions";
import comingSoonImg from "../../assets/images/defultlogo.png";

// inside navItems array
const navItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: <Home size={20} />,
    highlight: true,
    permission: "dashboard:view",
  },

  {
    name: "Shippers",
    icon: <Truck size={20} />,
    subPaths: [
      { name: "Shippers List", path: "/shippers", permission: "shippers:list" },
    ],
  },

  {
    name: "Customers",
    icon: <Users size={20} />,
    subPaths: [
      { name: "Customers List", path: "/customers", permission: "customers:list" },
    ],
  },

  {
    name: "Shipments",
    icon: <ShieldCheck size={20} />,
    subPaths: [
      { name: "All Shipments", path: "/shipments", permission: "shipments:list" },
    ],
  },

  {
    name: "Horse Attributes",
    icon: <Leaf size={20} />,
    subPaths: [
      { name: "Breed List", path: "/breeds", permission: "horse_attributes:breeds" },
      { name: "Colors", path: "/colors", permission: "horse_attributes:colors" },
      { name: "Sexes", path: "/sexes", permission: "horse_attributes:sexes" },
    ],
  },

  {
    name: "Newsletter",
    icon: <Mail size={20} />,
    subPaths: [
      {
        name: "Subscribers",
        path: "/newsletter-subscribers",
        permission: "newsletter:subscribers",
      },
      // You can add more newsletter actions here later
    ],
  },

  {
    name: "Notifications",
    icon: <Bell size={20} />,
    subPaths: [
      {
        name: "All Notifications",
        path: "/notifications",
        permission: "notifications:list",
      },
    ],
  },
  {
    name: "Support",
    icon: <MessageSquareText size={20} />,
    subPaths: [
      {
        name: "Support Inbox",
        path: "/support",
        permission: "support:list",
      },
      { name: "Help Articles", path: "/help-articles", permission: "support:list" },
    ],
  },

  {
  name: "Platform",
  icon: <CreditCard size={20} />,
  subPaths: [
    {
      name: "Platform Settings",
      path: "/platform-settings",
      permission: "platform:settings",
    },
    {
      name: "Stripe Payments",
      path: "/stripe-payments",
      permission: "platform:stripe_payments",
    },
    {
      name: "Subscription Settings",
      path: "/subscription-settings",
      permission: "platform:subscriptions",
    },
  ],
},

  {
    name: "Legal",
    icon: <BookOpen size={20} />,
    subPaths: [
      {
        name: "Privacy Policy",
        path: "/privacy-policy",
        permission: "legal:privacy_policy",
      },
      {
        name: "Terms & Conditions",
        path: "/terms-conditions",
        permission: "legal:terms_conditions",
      },
    ],
  },

  {
    name: "Account",
    icon: <UserCircle size={20} />,
    subPaths: [
      { name: "Admin Profile", path: "/profile", permission: "account:profile" },
      { name: "Admin Users", path: "/admin-users", superAdminOnly: true },
      { name: "Settings", path: "/settings", permission: "account:settings" },
    ],
  },
];

const AdminSidebar = ({
  sidebarOpen,
  setSidebarOpen,
  mobileOpen,
  setMobileOpen,
  isDesktop,
}) => {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const expanded = sidebarOpen || !isDesktop;
  const isGroupActive = (item) => item.subPaths?.some(
    (sub) => matchPath({ path: sub.path, end: false }, pathname)
  );
  const isGroupOpen = (item) => Boolean(dropdowns[item.name] || isGroupActive(item));
  const { darkMode, toggleTheme } = useTheme();
  const [dropdowns, setDropdowns] = useState({});
  const [helpModalOpen, setHelpModalOpen] = useState(false);

  // Auto logout on 401
  useEffect(() => {
    if (!token) return;

    const interceptor = axios.interceptors.response.use(
      (res) => res,
      async (error) => {
        if (error.response?.status === 401) {
          await logout();
          navigate("/login", { replace: true });
        }
        return Promise.reject(error);
      }
    );

    return () => axios.interceptors.response.eject(interceptor);
  }, [token, logout, navigate]);

  const toggleDropdown = (name) => {
    setDropdowns((prev) => ({ [name]: !prev[name] }));
  };

  const visibleNavItems = navItems
    .filter((item) => hasAdminPermission(user, item.permission))
    .map((item) => ({
      ...item,
      subPaths: item.subPaths?.filter(
        (subPath) =>
          (!subPath.superAdminOnly || user?.role === "super-admin") &&
          hasAdminPermission(user, subPath.permission)
      ),
    }))
    .filter((item) => !item.subPaths || item.subPaths.length > 0);

  const sidebarWidth = sidebarOpen ? "w-64" : "w-20";

  return (
    <>
      {/* Mobile overlay */}
      {!isDesktop && mobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 "
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 h-full z-30 bg-white dark:bg-gray-900 shadow-lg
          transition-all duration-300 flex flex-col border-r dark:border-gray-700
          ${isDesktop ? sidebarWidth : "w-64"}
          ${
            isDesktop
              ? "translate-x-0"
              : mobileOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-2 border-b dark:border-gray-700">
          <div className="flex items-center gap-2">
            <img
              src={comingSoonImg}
              alt="Logo"
              className="w-8 h-8 object-contain"
            />

            {expanded && (
              <h2 className="font-bold text-black dark:text-white">
                Horse shipt
              </h2>
            )}
          </div>

          {isDesktop ? (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="dark:text-white"
            >
              {sidebarOpen ? <LuArrowLeftFromLine /> : <LuArrowRightFromLine />}
            </button>
          ) : (
            <button onClick={() => setMobileOpen(false)}>
              <LuArrowLeftFromLine />
            </button>
          )}
        </div>

        {/* Menu */}
        <nav className="flex-1 overflow-y-auto p-2 space-y-1 app-sidebar-scrollbar">
          {visibleNavItems.map((item) => (
            <div key={item.name}>
              {/* Highlighted dashboard link */}
              {item.highlight && (
                <NavLink
                  to={item.path}
                  onClick={() => !isDesktop && setMobileOpen(false)}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 overflow-hidden rounded-lg border px-2 py-2 transition
                    ${
                      sidebarOpen ? "mb-3" : "mb-2 justify-center px-2"
                    }
                    ${
                      isActive
                        ? "border-system-primary/30 bg-system-primary/10 text-system-primary shadow-sm dark:border-[#E8D7AD]/30 dark:bg-[#E8D7AD]/10 dark:text-[#E8D7AD]"
                        : "border-gray-200 bg-gray-50 text-gray-900 hover:border-system-primary/30 hover:bg-system-primary/10 hover:text-system-primary dark:border-gray-700 dark:bg-gray-800/70 dark:text-white dark:hover:border-[#E8D7AD]/30 dark:hover:bg-[#E8D7AD]/10 dark:hover:text-[#E8D7AD]"
                    }`
                  }
                >
                  <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-system-primary dark:bg-[#E8D7AD]" />
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white shadow-sm dark:bg-gray-900">
                    {item.icon}
                  </span>
                  {expanded && (
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm font-semibold leading-5">
                        {item.name}
                      </span>
                      <span className="text-xs leading-4 text-gray-500 dark:text-gray-400">
                        Admin overview
                      </span>
                    </span>
                  )}
                </NavLink>
              )}

              {/* Normal link */}
              {!item.highlight && !item.subPaths && (
                <NavLink
                  to={item.path}
                  onClick={() => !isDesktop && setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded transition
                    ${
                      isActive
                        ? "bg-gray-100 dark:bg-gray-800 text-system-primary"
                        : "text-black dark:text-white hover:bg-gray-100 hover:text-system-primary dark:hover:bg-gray-800 dark:hover:text-[#E8D7AD]"
                    }`
                  }
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    {item.icon}
                  </span>
                  {expanded && <span>{item.name}</span>}
                </NavLink>
              )}

              {/* Dropdown */}
              {item.subPaths && (
                <>
                  <button
                    onClick={() => {
                      if (isDesktop && !sidebarOpen) setSidebarOpen(true);
                      toggleDropdown(item.name);
                    }}
                    aria-expanded={expanded && isGroupOpen(item)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded transition ${
                      isGroupActive(item)
                        ? "bg-system-primary/10 text-system-primary font-semibold dark:text-[#E8D7AD]"
                        : "text-black dark:text-white hover:bg-gray-100 hover:text-system-primary dark:hover:bg-gray-800 dark:hover:text-[#E8D7AD]"
                    }`}
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                    {expanded && (
                      <span className="flex-1 text-left">{item.name}</span>
                    )}
                    {expanded &&
                      (isGroupOpen(item) ? (
                        <RiArrowDropUpLine size={22} />
                      ) : (
                        <RiArrowDropDownLine size={22} />
                      ))}
                  </button>

                  {isGroupOpen(item) && expanded && (
                    <div className="ml-8 mt-1 mb-1 space-y-1">
                      {item.subPaths.map((sub) => (
                        <NavLink
                          key={sub.path}
                          to={sub.path}
                          onClick={() => !isDesktop && setMobileOpen(false)}
                          className={({ isActive }) =>
                            `block px-2 py-1 rounded text-sm transition
                            ${
                              isActive
                                ? "bg-gray-100 dark:bg-gray-800 text-system-primary font-medium ml-2"
                                : "text-black dark:text-white hover:bg-gray-100 hover:text-system-primary dark:hover:bg-gray-800 dark:hover:text-[#E8D7AD] ml-2"
                            }`
                          }
                        >
                          {sub.name}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </nav>

        {/* Bottom Settings */}
        <div className="p-3 border-t dark:border-gray-700 space-y-2">
          <button
            onClick={toggleTheme}
            className="w-full min-h-10 flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-gray-100 dark:bg-gray-800 text-black dark:text-white hover:bg-gray-200 dark:hover:bg-gray-700 transition"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
            {expanded && (
              <span className="text-sm font-medium">
                {darkMode ? "Light Mode" : "Dark Mode"}
              </span>
            )}
          </button>

          <button
            onClick={() => setHelpModalOpen(!helpModalOpen)}
            className="w-full min-h-10 flex justify-center py-2 rounded-md bg-gray-100 dark:bg-gray-800 dark:text-white"
          >
            <CiCircleQuestion size={20} />
          </button>

          {helpModalOpen && (
            <div className="mt-3 p-3 bg-white dark:bg-gray-800 rounded-md shadow border dark:border-gray-700">
              <div className="text-sm dark:text-white">
                <p className="font-medium">Need help?</p>
                {hasAdminPermission(user, "support:list") && <NavLink to="/help-articles" onClick={() => setHelpModalOpen(false)} className="block mt-2 underline">Open Help Articles</NavLink>}
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Browse or manage instructions under Support → Help Articles.
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
