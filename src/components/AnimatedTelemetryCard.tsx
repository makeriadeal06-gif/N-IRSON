import * as React from "react";
import { useState } from "react";
import { cn } from "../lib/utils";

// --- Card Components ---

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {}

export function AnimatedCard({ className, ...props }: CardProps) {
  return (
    <div
      role="region"
      aria-labelledby="card-title"
      aria-describedby="card-description"
      className={cn(
        "group/animated-card relative w-full overflow-hidden rounded-2xl border border-white/5 bg-[#0a0a0a] shadow-2xl transition-all duration-300 hover:border-white/10",
        className
      )}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: CardProps) {
  return (
    <div
      role="group"
      className={cn(
        "flex flex-col space-y-1.5 border-t border-white/5 p-5 bg-[#0c0c0c]",
        className
      )}
      {...props}
    />
  );
}

interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}

export function CardTitle({ className, ...props }: CardTitleProps) {
  return (
    <h3
      className={cn(
        "text-sm font-mono uppercase tracking-wider text-white font-bold leading-none",
        className
      )}
      {...props}
    />
  );
}

interface CardDescriptionProps
  extends React.HTMLAttributes<HTMLParagraphElement> {}

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return (
    <p
      className={cn(
        "text-[10px] text-neutral-400 font-mono",
        className
      )}
      {...props}
    />
  );
}

export function CardVisual({ className, ...props }: CardProps) {
  return (
    <div
      className={cn("h-[180px] w-full overflow-hidden relative flex items-center justify-center bg-black/40", className)}
      {...props}
    />
  );
}

// --- Visual3 Component and its Sub-components ---

interface Visual3Props {
  mainColor?: string;
  secondaryColor?: string;
  gridColor?: string;
  badge1Text?: string;
  badge2Text?: string;
  tooltipTitle?: string;
  tooltipDesc?: string;
  filterValue?: string;
  chartType?: 'demand' | 'performance' | 'signals' | 'geometry' | 'latency';
  customData?: { heights: number[]; percentages: string[]; labels: string[] };
}

const CHART_DATA_MAP: Record<
  string,
  Record<
    string,
    { heights: number[]; percentages: string[]; labels: string[] }
  >
> = {
  demand: {
    "7d": {
      heights: [25, 40, 65, 85, 55, 45, 75, 95, 110, 85, 50, 35, 30, 20],
      percentages: ["6.2%", "8.1%", "12.4%", "15.8%", "10.2%", "8.5%", "13.9%", "16.1%", "18.5%", "15.0%", "9.2%", "6.8%", "5.5%", "3.8%"],
      labels: ["Seg AM", "Seg PM", "Ter AM", "Ter PM", "Qua AM", "Qua PM", "Qui AM", "Qui PM", "Sex AM", "Sex PM", "Sáb AM", "Sáb PM", "Dom AM", "Dom PM"]
    },
    "30d": {
      heights: [40, 50, 60, 55, 70, 85, 90, 75, 80, 105, 110, 90, 65, 45],
      percentages: ["5.2%", "6.5%", "7.8%", "7.1%", "9.1%", "11.0%", "11.7%", "9.7%", "10.4%", "13.6%", "14.3%", "11.7%", "8.4%", "5.8%"],
      labels: ["Dias 1-2", "Dias 3-4", "Dias 5-6", "Dias 7-8", "Dias 9-10", "Dias 11-12", "Dias 13-14", "Dias 15-16", "Dias 17-18", "Dias 19-20", "Dias 21-22", "Dias 23-24", "Dias 25-26", "Dias 27-28"]
    },
    "mes": {
      heights: [35, 45, 55, 65, 75, 85, 95, 100, 105, 90, 75, 60, 50, 40],
      percentages: ["5.5%", "6.2%", "7.1%", "8.3%", "9.5%", "11.2%", "12.8%", "14.5%", "15.1%", "13.0%", "10.2%", "8.5%", "7.0%", "5.1%"],
      labels: ["D1-D2", "D3-D4", "D5-D6", "D7-D8", "D9-D10", "D11-D12", "D13-D14", "D15-D16", "D17-D18", "D19-D20", "D21-D22", "D23-D24", "D25-D26", "D27-D28"]
    },
    "ano": {
      heights: [45, 55, 65, 70, 85, 95, 100, 105, 110, 95, 80, 75, 60, 50],
      percentages: ["5.8%", "7.1%", "8.4%", "9.1%", "11.0%", "12.3%", "13.0%", "13.6%", "14.3%", "12.3%", "10.4%", "9.7%", "7.8%", "6.5%"],
      labels: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez", "Média", "Geral"]
    }
  },
  performance: {
    "7d": {
      heights: [85, 90, 95, 92, 88, 94, 96, 98, 99, 97, 80, 75, 70, 82],
      percentages: ["96.2%", "97.0%", "98.5%", "97.8%", "96.9%", "98.1%", "98.8%", "99.2%", "99.6%", "98.9%", "94.5%", "93.0%", "91.8%", "95.2%"],
      labels: ["Seg AM", "Seg PM", "Ter AM", "Ter PM", "Qua AM", "Qua PM", "Qui AM", "Qui PM", "Sex AM", "Sex PM", "Sáb AM", "Sáb PM", "Dom AM", "Dom PM"]
    },
    "30d": {
      heights: [75, 80, 85, 90, 80, 85, 95, 100, 92, 88, 94, 96, 98, 99],
      percentages: ["92.4%", "93.1%", "95.0%", "96.2%", "93.5%", "94.8%", "97.5%", "99.1%", "95.6%", "94.0%", "96.8%", "97.9%", "98.5%", "99.4%"],
      labels: ["Semana 1", "Semana 1", "Semana 2", "Semana 2", "Semana 3", "Semana 3", "Semana 4", "Semana 4", "Média", "Fase A", "Fase B", "Fase C", "Fase D", "Geral"]
    },
    "mes": {
      heights: [80, 85, 90, 92, 95, 98, 86, 91, 94, 97, 88, 95, 95, 96],
      percentages: ["93.5%", "94.8%", "96.2%", "96.9%", "97.8%", "98.9%", "95.1%", "96.5%", "97.3%", "98.2%", "95.8%", "97.7%", "97.5%", "98.0%"],
      labels: ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9", "P10", "P11", "P12", "Meta", "Geral"]
    },
    "ano": {
      heights: [82, 86, 88, 90, 93, 95, 98, 96, 94, 95, 91, 97, 98, 96],
      percentages: ["94.2%", "95.0%", "95.8%", "96.5%", "97.1%", "97.8%", "99.0%", "98.4%", "97.5%", "97.9%", "96.0%", "98.8%", "99.2%", "98.0%"],
      labels: ["Jan-Fev", "Mar-Abr", "Mai-Jun", "Jul-Ago", "Set-Out", "Nov-Dez", "Q1 Avg", "Q2 Avg", "Q3 Avg", "Q4 Avg", "Semestre 1", "Semestre 2", "Meta", "Geral"]
    }
  },
  signals: {
    "7d": {
      heights: [30, 45, 60, 50, 70, 85, 95, 80, 65, 55, 40, 30, 25, 20],
      percentages: ["99.2% Est.", "99.4% Est.", "99.8% Est.", "99.5% Est.", "99.1% Est.", "99.6% Est.", "99.9% Est.", "99.4% Est.", "99.2% Est.", "99.7% Est.", "99.3% Est.", "99.5% Est.", "99.1% Est.", "99.8% Est."],
      labels: ["F1 (142.1)", "F2 (142.3)", "F3 (142.5)", "F4 (142.7)", "F5 (142.9)", "F6 (143.1)", "F7 (143.3)", "F8 (143.5)", "F9 (143.7)", "F10 (143.9)", "F11 (144.1)", "F12 (144.3)", "F13 (144.5)", "F14 (144.7)"]
    },
    "30d": {
      heights: [30, 45, 60, 50, 70, 85, 95, 80, 65, 55, 40, 30, 25, 20],
      percentages: ["99.2% Est.", "99.4% Est.", "99.8% Est.", "99.5% Est.", "99.1% Est.", "99.6% Est.", "99.9% Est.", "99.4% Est.", "99.2% Est.", "99.7% Est.", "99.3% Est.", "99.5% Est.", "99.1% Est.", "99.8% Est."],
      labels: ["F1 (142.1)", "F2 (142.3)", "F3 (142.5)", "F4 (142.7)", "F5 (142.9)", "F6 (143.1)", "F7 (143.3)", "F8 (143.5)", "F9 (143.7)", "F10 (143.9)", "F11 (144.1)", "F12 (144.3)", "F13 (144.5)", "F14 (144.7)"]
    },
    "mes": {
      heights: [30, 45, 60, 50, 70, 85, 95, 80, 65, 55, 40, 30, 25, 20],
      percentages: ["99.2% Est.", "99.4% Est.", "99.8% Est.", "99.5% Est.", "99.1% Est.", "99.6% Est.", "99.9% Est.", "99.4% Est.", "99.2% Est.", "99.7% Est.", "99.3% Est.", "99.5% Est.", "99.1% Est.", "99.8% Est."],
      labels: ["F1 (142.1)", "F2 (142.3)", "F3 (142.5)", "F4 (142.7)", "F5 (142.9)", "F6 (143.1)", "F7 (143.3)", "F8 (143.5)", "F9 (143.7)", "F10 (143.9)", "F11 (144.1)", "F12 (144.3)", "F13 (144.5)", "F14 (144.7)"]
    },
    "ano": {
      heights: [30, 45, 60, 50, 70, 85, 95, 80, 65, 55, 40, 30, 25, 20],
      percentages: ["99.2% Est.", "99.4% Est.", "99.8% Est.", "99.5% Est.", "99.1% Est.", "99.6% Est.", "99.9% Est.", "99.4% Est.", "99.2% Est.", "99.7% Est.", "99.3% Est.", "99.5% Est.", "99.1% Est.", "99.8% Est."],
      labels: ["F1 (142.1)", "F2 (142.3)", "F3 (142.5)", "F4 (142.7)", "F5 (142.9)", "F6 (143.1)", "F7 (143.3)", "F8 (143.5)", "F9 (143.7)", "F10 (143.9)", "F11 (144.1)", "F12 (144.3)", "F13 (144.5)", "F14 (144.7)"]
    }
  }
};

export function Visual3({
  mainColor = "#ffffff",
  secondaryColor = "#737373",
  gridColor = "rgba(255, 255, 255, 0.05)",
  badge1Text = "+15,2%",
  badge2Text = "+18,7%",
  tooltipTitle = "Frequência de Calibração",
  tooltipDesc = "Resposta em tempo real dos sensores.",
  filterValue = "7d",
  chartType,
  customData,
}: Visual3Props) {
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [cardHovered, setCardHovered] = useState(false);

  let resolvedType = chartType;
  if (!resolvedType && tooltipTitle) {
    if (tooltipTitle.includes("Atividade") || tooltipTitle.includes("Demand")) resolvedType = "demand";
    else if (tooltipTitle.includes("Desempenho") || tooltipTitle.includes("Performance")) resolvedType = "performance";
    else resolvedType = "signals";
  }
  if (!resolvedType) resolvedType = "demand";

  // Sanitize / map filter values passed from select options or raw values
  let activeFilter = filterValue;
  if (filterValue === "Últimos 7 dias") activeFilter = "7d";
  else if (filterValue === "Últimos 30 dias") activeFilter = "30d";
  else if (filterValue === "Este mês") activeFilter = "mes";
  else if (filterValue === "Este ano") activeFilter = "ano";

  const dataSet = customData || CHART_DATA_MAP[resolvedType]?.[activeFilter] || CHART_DATA_MAP[resolvedType]?.["7d"] || CHART_DATA_MAP.demand["7d"];

  return (
    <div 
      className="relative h-full w-full flex items-center justify-center overflow-hidden"
      onMouseEnter={() => setCardHovered(true)}
      onMouseLeave={() => setCardHovered(false)}
    >
      <div className="relative h-full w-full overflow-hidden rounded-t-lg">
        <Layer4
          color={mainColor}
          secondaryColor={secondaryColor}
          dataSet={dataSet}
          hoveredBarIndex={hoveredBarIndex}
          setHoveredBarIndex={setHoveredBarIndex}
          cardHovered={cardHovered}
        />
        <Layer3 color={mainColor} />
        <Layer1 color={mainColor} secondaryColor={secondaryColor} badge1={badge1Text} badge2={badge2Text} />
        <EllipseGradient color={mainColor} />
        <GridLayer color={gridColor} />
      </div>
    </div>
  );
}

interface LayerProps {
  color: string;
  secondaryColor?: string;
  hovered?: boolean;
}

const GridLayer: React.FC<{ color: string }> = ({ color }) => {
  return (
    <div
      style={{ "--grid-color": color } as React.CSSProperties}
      className="pointer-events-none absolute inset-0 z-[4] h-full w-full bg-transparent bg-[linear-gradient(to_right,var(--grid-color)_1px,transparent_1px),linear-gradient(to_bottom,var(--grid-color)_1px,transparent_1px)] bg-[size:20px_20px] bg-center opacity-70 [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_60%,transparent_100%)]"
    />
  );
};

const EllipseGradient: React.FC<{ color: string }> = ({ color }) => {
  return (
    <div className="absolute inset-0 z-[5] flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 356 180"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="356" height="180" fill="url(#paint0_radial_12_207)" />
        <defs>
          <radialGradient
            id="paint0_radial_12_207"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(178 98) rotate(90) scale(98 178)"
          >
            <stop stopColor={color} stopOpacity="0.25" />
            <stop offset="0.34" stopColor={color} stopOpacity="0.15" />
            <stop offset="1" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
};

interface Layer1Props extends LayerProps {
  badge1: string;
  badge2: string;
}

const Layer1: React.FC<Layer1Props> = ({ color, secondaryColor, badge1, badge2 }) => {
  return (
    <div
      className="absolute top-4 left-4 z-[8] flex items-center gap-1.5"
      style={
        {
          "--color": color,
          "--secondary-color": secondaryColor,
        } as React.CSSProperties
      }
    >
      <div className="flex shrink-0 items-center rounded-full border border-white/5 bg-black/40 px-2 py-0.5 backdrop-blur-sm transition-opacity duration-300 ease-in-out group-hover/animated-card:opacity-0">
        <div className="h-1.5 w-1.5 rounded-full bg-[var(--color)] animate-pulse" />
        <span className="ml-1.5 text-[9px] font-mono text-white/90">
          {badge1}
        </span>
      </div>
      <div className="flex shrink-0 items-center rounded-full border border-white/5 bg-black/40 px-2 py-0.5 backdrop-blur-sm transition-opacity duration-300 ease-in-out group-hover/animated-card:opacity-0">
        <div className="h-1.5 w-1.5 rounded-full bg-[var(--secondary-color)] animate-pulse" />
        <span className="ml-1.5 text-[9px] font-mono text-white/90">
          {badge2}
        </span>
      </div>
    </div>
  );
};

interface Layer2Props {
  color: string;
  title: string;
  desc: string;
}

const Layer2: React.FC<Layer2Props> = ({ color, title, desc }) => {
  return (
    <div
      className="group relative h-full w-[356px] pointer-events-none"
      style={{ "--color": color } as React.CSSProperties}
    >
      <div className="ease-[cubic-bezier(0.6,0.6,0,1)] absolute inset-0 z-[7] flex w-[356px] translate-y-full items-start justify-center bg-transparent p-4 transition-transform duration-500 group-hover/animated-card:translate-y-0 pointer-events-none">
        <div className="ease-[cubic-bezier(0.6,0,1)] rounded-xl border border-white/10 bg-black/80 p-3 opacity-0 backdrop-blur-md transition-opacity duration-500 group-hover/animated-card:opacity-100 shadow-2xl pointer-events-none">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 shrink-0 rounded-full bg-[var(--color)] animate-ping" />
            <p className="text-xs font-mono font-bold text-white">
              {title}
            </p>
          </div>
          <p className="text-[10px] font-mono text-neutral-400 mt-1">
            {desc}
          </p>
        </div>
      </div>
    </div>
  );
};

const Layer3: React.FC<{ color: string }> = ({ color }) => {
  return (
    <div className="ease-[cubic-bezier(0.6,0.6,0,1)] absolute inset-0 z-[6] flex translate-y-full items-center justify-center opacity-0 transition-all duration-500 group-hover/animated-card:translate-y-0 group-hover/animated-card:opacity-100">
      <svg
        viewBox="0 0 356 180"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="356" height="180" fill="url(#paint0_linear_29_3)" />
        <defs>
          <linearGradient
            id="paint0_linear_29_3"
            x1="178"
            y1="0"
            x2="178"
            y2="180"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0.35" stopColor={color} stopOpacity="0" />
            <stop offset="1" stopColor={color} stopOpacity="0.3" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

interface Layer4Props {
  color: string;
  secondaryColor: string;
  dataSet: { heights: number[]; percentages: string[]; labels: string[] };
  hoveredBarIndex: number | null;
  setHoveredBarIndex: (index: number | null) => void;
  cardHovered: boolean;
}

const HOVER_DELTAS = [-10, 15, -25, 20, -15, 10, -30, 15, -10, 25, -15, 20, -25, 30];

const Layer4: React.FC<Layer4Props> = ({
  color,
  secondaryColor,
  dataSet,
  hoveredBarIndex,
  setHoveredBarIndex,
  cardHovered,
}) => {
  let pctLeft = 0;
  let pctTop = 0;
  if (hoveredBarIndex !== null) {
    const xCenter = 40 + hoveredBarIndex * 20 + 7;
    pctLeft = (xCenter / 356) * 100;
    const barHeight = cardHovered
      ? Math.max(10, dataSet.heights[hoveredBarIndex] + HOVER_DELTAS[hoveredBarIndex % HOVER_DELTAS.length])
      : dataSet.heights[hoveredBarIndex];
    const yTop = 140 - barHeight;
    pctTop = (yTop / 180) * 100;
  }

  return (
    <div className="ease-[cubic-bezier(0.6,0.6,0,1)] absolute inset-0 z-[10] flex h-full w-full items-center justify-center transition-transform duration-500 text-neutral-800/10 dark:text-white/15">
      <svg viewBox="0 0 356 180" preserveAspectRatio="none" className="w-full h-full overflow-visible">
        {dataSet.heights.map((height, index) => {
          const x = 40 + index * 20;
          
          // Resting height is the real 100% height. Active height fluctuates just like the original animation!
          const activeHeight = Math.max(10, height + HOVER_DELTAS[index % HOVER_DELTAS.length]);
          const currentHeight = cardHovered ? activeHeight : height;
          const y = 140 - currentHeight;
          
          const isHovered = hoveredBarIndex === index;
          
          // Gray and white theme as requested ("cinza e branco")
          const barColor = index % 2 === 0 ? color : secondaryColor;

          return (
            <rect
              key={index}
              width="14"
              height={currentHeight}
              x={x}
              y={y}
              fill={isHovered ? "#ffffff" : barColor}
              opacity={hoveredBarIndex !== null && !isHovered ? 0.35 : 0.95}
              rx="3"
              ry="3"
              className="cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.6,0.6,0,1)] hover:filter hover:brightness-125"
              onMouseEnter={() => setHoveredBarIndex(index)}
              onMouseLeave={() => setHoveredBarIndex(null)}
            />
          );
        })}
      </svg>

      {/* Floating Tooltip inside the exact same scaling context container so that it remains perfectly aligned */}
      {hoveredBarIndex !== null && (
        <div
          className="absolute z-[40] pointer-events-none bg-black/95 border border-white/20 text-white px-2.5 py-1.5 rounded-lg backdrop-blur-md shadow-2xl text-center flex flex-col items-center transition-all duration-150 ease-out animate-in fade-in zoom-in-95"
          style={{
            left: `${pctLeft}%`,
            top: `${pctTop}%`,
            transform: 'translate(-50%, -120%)',
          }}
        >
          <span className="text-[9px] font-mono font-bold text-neutral-400 uppercase tracking-widest leading-none">
            {dataSet.labels[hoveredBarIndex]}
          </span>
          <span className="text-xs font-sans font-black text-white mt-0.5 whitespace-nowrap">
            {dataSet.percentages[hoveredBarIndex]}
          </span>
          {/* Tiny bottom indicator triangle */}
          <div className="absolute bottom-[-4px] left-1/2 -translate-x-1/2 w-2 h-2 bg-black border-r border-b border-white/20 rotate-45" />
        </div>
      )}
    </div>
  );
};
