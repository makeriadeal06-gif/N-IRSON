import React, { useState, useMemo } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  DashboardSquare01Icon,
  UserGroupIcon,
  Message01Icon,
  Folder02Icon,
  Add01Icon,
  CircleArrowUpRight02Icon,
  Search01Icon,
  BarChartIcon,
  Tick01Icon,
  Settings02Icon,
  InformationCircleIcon,
  DatabaseIcon,
  Mail01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { cn } from "../../lib/utils";

interface TabConfig {
  id: string;
  label: string;
  icon: any;
  badge?: string;
  header: string;
  description: string;
}

const TABS: TabConfig[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: DashboardSquare01Icon,
    header: "Project Overview",
    description: "Daily summary of your team performance.",
  },
  {
    id: "management",
    label: "Management",
    icon: UserGroupIcon,
    header: "Team Management",
    description: "Manage roles and user permissions.",
    badge: "10",
  },
  {
    id: "threads",
    label: "Threads",
    icon: Message01Icon,
    header: "Communications",
    description: "High-priority team discussions.",
    badge: "12",
  },
  {
    id: "resources",
    label: "Resources",
    icon: Folder02Icon,
    header: "System Assets",
    description: "Shared documentation and media logs.",
  },
];

const BentoCard = () => {
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerBentoToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const content = useMemo(() => {
    switch (activeTab.id) {
      case "dashboard":
        return <OverviewDashboard onAction={triggerBentoToast} />;
      case "management":
        return <ManagementDashboard onAction={triggerBentoToast} />;
      case "threads":
        return <ThreadsDashboard onAction={triggerBentoToast} />;
      case "resources":
        return <ResourcesDashboard onAction={triggerBentoToast} />;
      default:
        return null;
    }
  }, [activeTab.id, triggerBentoToast]);

  return (
    <div className="flex items-center justify-center w-full antialiased">
      <div className="group relative w-full max-w-xl overflow-hidden rounded-3xl sm:rounded-4xl border border-neutral-900/40 bg-[#0b0b0d]/90 shadow-2xl shadow-primary/5 transition-all duration-500 hover:shadow-primary/10 hover:-translate-y-1 m-0">
        
        {/* Bento Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute top-4 right-4 bg-white text-black font-sans text-[10px] font-bold px-3 py-1.5 rounded-xl shadow-2xl z-50 flex items-center gap-2 border border-white/20"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="p-4 sm:p-6 space-y-1.5 z-10 relative">
          <h2 className="text-xs text-neutral-500 uppercase font-mono tracking-wider">
            Project Dashboard
          </h2>
          <p className="text-lg sm:text-2xl text-white font-medium leading-snug max-w-[480px]">
            High-performance analytics and team collaboration tools in one
            place.
          </p>
        </div>

        <div className="relative w-full h-[260px] sm:h-[300px] overflow-hidden rounded-2xl sm:rounded-[2rem] ">
          <div className="absolute top-16 left-16 w-full h-full bg-[#050505] rounded-3xl border border-neutral-900/50 opacity-80" />

          <div className="absolute top-8 left-24 w-full h-full bg-[#0b0b0d] rounded-tl-3xl shadow-xl flex flex-col overflow-hidden ring-6 ring-neutral-900/60">
            <div className="px-5 py-4 rounded-tl-3xl border-b border-neutral-900/70 flex items-center relative backdrop-blur-sm">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-neutral-500/20" />
                <div className="w-2 h-2 rounded-full bg-neutral-500/20" />
                <div className="w-2 h-2 rounded-full bg-neutral-500/20" />
              </div>
              <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
                <span className="text-xs text-neutral-500 uppercase tracking-wider font-mono">
                  Workspace
                </span>
              </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
              <div className="w-36 border-r border-neutral-900/30 p-2 flex flex-col gap-1 pt-6 bg-neutral-950/20">
                <LayoutGroup>
                  {TABS.map((tab) => {
                    const isActive = activeTab.id === tab.id;
                    const Icon = tab.icon;

                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab)}
                        className={cn(
                          "relative flex items-center gap-1.5 p-2 rounded-xl text-xs transition-colors cursor-pointer",
                          isActive
                            ? "text-white"
                            : "text-neutral-400 hover:text-white",
                        )}
                      >
                        <HugeiconsIcon
                          icon={Icon}
                          size={14}
                          className="z-20 shrink-0 relative"
                        />
                        <span className="truncate z-20 relative font-medium">
                          {tab.label}
                        </span>
                        {tab.badge && (
                          <span
                            className={cn(
                              "ml-auto text-[8px] leading-none py-0.5 px-1 rounded-md tabular-nums transition-all z-20 relative",
                              isActive
                                ? "bg-white/10 text-white border border-white/20"
                                : "bg-neutral-900 text-neutral-500 border border-transparent",
                            )}
                          >
                            {tab.badge}
                          </span>
                        )}

                        {isActive && (
                          <motion.div
                            layoutId="sidebar-pill"
                            className="absolute left-0 w-[2px] h-4 rounded-full bg-white z-30 border border-white/20"
                            transition={{
                              type: "spring",
                              bounce: 0.2,
                              duration: 0.6,
                            }}
                          />
                        )}
                        {isActive && (
                          <motion.div
                            layoutId="backgroundIndicator"
                            className="absolute inset-0 rounded-lg bg-neutral-900 border border-neutral-800/40"
                            transition={{
                              type: "spring",
                              bounce: 0.2,
                              duration: 0.6,
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </LayoutGroup>
              </div>

              <div className="flex-1 bg-[#0b0b0d] p-5 pt-6 flex flex-col gap-4 overflow-hidden relative text-left">
                <header className="flex flex-col gap-0.5">
                  <h3 className="text-[10px] font-bold text-white tracking-wider line-clamp-1 uppercase opacity-80 font-mono">
                    {activeTab.header}
                  </h3>
                  <p className="text-[10px] text-neutral-400 font-normal leading-tight line-clamp-1">
                    {activeTab.description}
                  </p>
                </header>

                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={activeTab.id}
                    initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                    transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                    className="flex-1"
                  >
                    {content}
                  </motion.div>
                </AnimatePresence>

                <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-[#0b0b0d] to-transparent pointer-events-none z-20" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BentoCard;

const OverviewDashboard = ({ onAction }: { onAction: (msg: string) => void }) => (
  <div className="flex flex-col gap-3 h-full">
    <div 
      onClick={() => onAction("Acessando relatório de performance de equipe.")}
      className="relative p-3.5 rounded-xl border border-neutral-900/40 bg-gradient-to-br from-[#0b0b0d] to-neutral-900/20 overflow-hidden text-left cursor-pointer hover:bg-neutral-900/40 transition-all"
    >
      <div className="flex flex-col gap-2 relative z-10">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-medium text-neutral-400">
            Team Performance
          </span>
          <HugeiconsIcon
            icon={CircleArrowUpRight02Icon}
            size={12}
            className="text-white"
          />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xl font-medium tracking-tight text-white">
            94.2%
          </span>
          <div className="w-full h-1 bg-neutral-950 rounded-full overflow-hidden mt-1">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "94.2%" }}
              className="h-full bg-white rounded-full"
            />
          </div>
        </div>
        <span className="text-[9px] text-neutral-500">
          Score for Search & Delivery campaigns
        </span>
      </div>
      <div className="absolute -right-2 -bottom-2 opacity-[0.03] scale-150 rotate-12 text-white">
        <HugeiconsIcon icon={BarChartIcon} size={64} />
      </div>
    </div>

    <div className="grid grid-cols-2 gap-2 text-left">
      <div 
        onClick={() => onAction("Filtro aplicado: Palavras-chave.")}
        className="p-3 rounded-xl border border-neutral-900/40 bg-[#0b0b0d]/50 flex items-center justify-between cursor-pointer hover:bg-neutral-900/30 transition-all"
      >
        <div className="flex flex-col">
          <span className="text-[10px] font-medium text-white">1,070</span>
          <span className="text-[8px] text-neutral-500 uppercase font-medium">
            Keywords
          </span>
        </div>
        <HugeiconsIcon icon={Search01Icon} size={14} className="opacity-20" />
      </div>
      <div 
        onClick={() => onAction("Filtro aplicado: Créditos.")}
        className="p-3 rounded-xl border border-neutral-900/40 bg-[#0b0b0d]/50 flex items-center justify-between cursor-pointer hover:bg-neutral-900/30 transition-all"
      >
        <div className="flex flex-col">
          <span className="text-[10px] font-medium text-white">2.3M</span>
          <span className="text-[8px] text-neutral-500 uppercase font-medium">
            Credits
          </span>
        </div>
        <HugeiconsIcon
          icon={InformationCircleIcon}
          size={14}
          className="opacity-20"
        />
      </div>
    </div>
  </div>
);

const ManagementDashboard = ({ onAction }: { onAction: (msg: string) => void }) => (
  <div className="flex flex-col h-full text-left">
    <div className="rounded-xl border border-neutral-900/40 overflow-hidden flex flex-col h-full bg-[#0b0b0d]/50">
      <div className="bg-neutral-950/30 px-3 py-2 border-b border-neutral-900/40 flex items-center justify-between">
        <span className="text-[9px] font-semibold text-neutral-400 uppercase tracking-wider">
          Active Users
        </span>
        <div 
          onClick={() => onAction("Iniciando busca avançada de usuários.")}
          className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-[#050505] border border-neutral-900/40 cursor-pointer hover:border-neutral-700 transition-all"
        >
          <HugeiconsIcon
            icon={Search01Icon}
            size={10}
            className="text-neutral-500"
          />
          <span className="text-[8px] text-neutral-500 font-medium">
            Search
          </span>
        </div>
      </div>
      <div className="p-1 flex flex-col gap-0.5">
        {[
          {
            name: "Anthony Dionne",
            role: "Pending admin approval",
            status: "Waitlist",
            color: "bg-amber-400",
          },
          {
            name: "Nick Yahodin",
            role: "Dealership group admin",
            status: "Active",
            color: "bg-emerald-400",
          },
          {
            name: "Mujeeb Aimaq",
            role: "Dealership group user",
            status: "Active",
            color: "bg-emerald-400",
          },
        ].map((user, i) => (
          <div
            key={i}
            onClick={() => onAction(`Acessando perfil de ${user.name}`)}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-neutral-900/30 transition-colors group cursor-pointer"
          >
            <div className="w-6 h-6 rounded-full bg-[#050505] border border-neutral-900/40 flex items-center justify-center relative">
              <HugeiconsIcon
                icon={UserIcon}
                size={10}
                className="text-neutral-500"
              />
              <div
                className={cn(
                  "absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#0b0b0d]",
                  user.color,
                )}
              />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[10px] font-medium text-white truncate">
                {user.name}
              </span>
              <span className="text-[8px] text-neutral-500 truncate">
                {user.role}
              </span>
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <HugeiconsIcon
                icon={Settings02Icon}
                size={12}
                className="text-neutral-500"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const ThreadsDashboard = ({ onAction }: { onAction: (msg: string) => void }) => (
  <div className="flex flex-col gap-3 h-full text-left">
    <div className="grid grid-cols-2 gap-3">
      {[
        {
          title: "Create a Page",
          desc: "Build your project base.",
          icon: Folder02Icon,
          toast: "Página criada com sucesso!"
        },
        {
          title: "Create a Task",
          desc: "Organize with team.",
          icon: Tick01Icon,
          toast: "Tarefa adicionada com sucesso!"
        },
      ].map((card, i) => (
        <div
          key={i}
          className="p-3.5 rounded-xl border border-neutral-900/40 bg-[#0b0b0d]/50 flex flex-col gap-3 relative overflow-hidden group"
        >
          <div className="flex flex-col gap-1 z-10">
            <span className="text-[12px] font-medium text-white leading-tight">
              {card.title}
            </span>
            <span className="text-[9px] text-neutral-500 leading-tight">
              {card.desc}
            </span>
          </div>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onAction(card.toast);
            }}
            className="w-fit flex items-center gap-1.5 px-2 py-1 rounded-md bg-white text-black text-[8px] font-semibold transition-transform active:scale-95 hover:bg-neutral-200 z-10 cursor-pointer"
          >
            <HugeiconsIcon icon={Add01Icon} size={8} strokeWidth={3} />
            Create
          </button>
        </div>
      ))}
    </div>

    <div 
      onClick={() => onAction("Fixando novo item de workspace.")}
      className="mt-auto p-3 rounded-xl bg-neutral-900/20 border border-neutral-900/30 flex items-center justify-between cursor-pointer hover:bg-neutral-900/40 transition-all"
    >
      <div className="flex items-center gap-2">
        <div className="p-1 px-1.5 rounded-md bg-[#050505] border border-neutral-900/40">
          <HugeiconsIcon
            icon={InformationCircleIcon}
            size={10}
            className="text-neutral-500"
          />
        </div>
        <span className="text-[9px] text-neutral-500 font-medium">
          Pin a new item
        </span>
      </div>
      <HugeiconsIcon
        icon={Add01Icon}
        size={12}
        className="text-neutral-500/50"
      />
    </div>
  </div>
);

const ResourcesDashboard = ({ onAction }: { onAction: (msg: string) => void }) => (
  <div className="flex flex-col gap-3 h-full overflow-hidden text-left">
    <div className="flex-1 rounded-xl border border-neutral-900/40 flex flex-col bg-[#0b0b0d]/50 overflow-hidden">
      <div className="bg-neutral-950/30 px-3 py-2 border-b border-neutral-900/40 flex items-center justify-between">
        <span className="text-[9px] font-semibold text-neutral-400 uppercase tracking-wider">
          Archives & Logs
        </span>
        <HugeiconsIcon
          icon={DatabaseIcon}
          size={12}
          className="text-neutral-500/30"
        />
      </div>
      <div className="flex-1 p-1 overflow-y-auto scrollbar-none">
        {[
          {
            file: "design_spec_v2.pdf",
            size: "2.4 MB",
            type: "PDF",
            icon: Mail01Icon,
          },
          {
            file: "q4_performance.xls",
            size: "1.1 MB",
            type: "XLS",
            icon: BarChartIcon,
          },
          {
            file: "branding_assets.zip",
            size: "48 MB",
            type: "ZIP",
            icon: Folder02Icon,
          },
          {
            file: "system_logs.json",
            size: "4 KB",
            type: "JSON",
            icon: Folder02Icon,
          },
        ].map((item, i) => (
          <div
            key={i}
            onClick={() => onAction(`Fazendo download de: ${item.file}`)}
            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-neutral-900/30 transition-colors cursor-pointer group"
          >
            <div className="w-6 h-6 rounded-md bg-neutral-950/50 border border-neutral-900/40 flex items-center justify-center text-neutral-500 group-hover:text-white group-hover:bg-white/5 transition-colors">
              <HugeiconsIcon icon={item.icon} size={12} />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[10px] font-medium text-white truncate">
                {item.file}
              </span>
              <span className="text-[8px] text-neutral-500 tabular-nums uppercase">
                {item.size} • {item.type}
              </span>
            </div>
            <HugeiconsIcon
              icon={CircleArrowUpRight02Icon}
              size={10}
              className="text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity"
            />
          </div>
        ))}
      </div>
    </div>
  </div>
);
