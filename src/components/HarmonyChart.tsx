import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TrendingUp } from 'lucide-react';
import type { HarmonyStep } from '../shared/types';
import { InterestIcon } from './InterestIcon';

interface HarmonyChartProps {
  initialHarmony: number;
  history: HarmonyStep[];
}

interface ChartPoint {
  x: number;
  harmony: number;
  step: HarmonyStep | null;
}

export const HarmonyChart: React.FC<HarmonyChartProps> = ({ initialHarmony, history }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [width, setWidth] = useState(640);

  const defaultSelectedRound = useMemo(() => {
    if (history.length === 0) return null;
    const best = history.reduce((acc, cur) => (cur.delta > acc.delta ? cur : acc), history[0]);
    return best.roundIndex;
  }, [history]);

  const [selectedRound, setSelectedRound] = useState<number | null>(defaultSelectedRound);

  useEffect(() => {
    setSelectedRound(defaultSelectedRound);
  }, [defaultSelectedRound]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setWidth(el.clientWidth || 640);
    const observer = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width;
      if (nextWidth && nextWidth > 180) {
        setWidth(Math.round(nextWidth));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points = useMemo<ChartPoint[]>(() => {
    return [
      { x: 0, harmony: initialHarmony, step: null },
      ...history.map((step, idx) => ({
        x: idx + 1,
        harmony: step.harmonyAfter,
        step,
      })),
    ];
  }, [initialHarmony, history]);

  const topCloserSteps = useMemo(() => {
    return history
      .filter((s) => s.delta > 0)
      .slice()
      .sort((a, b) => b.delta - a.delta || a.roundIndex - b.roundIndex)
      .slice(0, 3);
  }, [history]);

  const activeStep = useMemo(() => {
    if (selectedRound === null) return null;
    return history.find((s) => s.roundIndex === selectedRound) ?? null;
  }, [history, selectedRound]);

  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode || points.length < 2) return;

    const height = 220;
    const margin = { top: 18, right: 20, bottom: 30, left: 42 };
    const innerWidth = Math.max(160, width - margin.left - margin.right);
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgNode);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('width', width).attr('height', height);

    const defs = svg.append('defs');
    const areaGrad = defs
      .append('linearGradient')
      .attr('id', 'qlove-harmony-area')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    areaGrad.append('stop').attr('offset', '0%').attr('stop-color', '#2EC4B6').attr('stop-opacity', 0.32);
    areaGrad.append('stop').attr('offset', '100%').attr('stop-color', '#2EC4B6').attr('stop-opacity', 0.02);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const values = points.map((p) => p.harmony);
    const minVal = d3.min(values) ?? 20;
    const maxVal = d3.max(values) ?? 80;
    const domainMin = Math.max(0, Math.floor((minVal - 10) / 5) * 5);
    const domainMax = Math.min(100, Math.ceil((maxVal + 10) / 5) * 5);

    const xScale = d3
      .scaleLinear()
      .domain([0, points.length - 1])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain([domainMin, Math.max(domainMin + 15, domainMax)])
      .range([innerHeight, 0]);

    // Horizontal grid lines
    const yTicks = yScale.ticks(4);
    g.append('g')
      .selectAll('line.grid-line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('class', 'grid-line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', 'rgba(255,255,255,0.06)')
      .attr('stroke-dasharray', '3,3');

    // Baseline (initialHarmony)
    const baseY = yScale(initialHarmony);
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', baseY)
      .attr('y2', baseY)
      .attr('stroke', 'rgba(148,163,184,0.35)')
      .attr('stroke-dasharray', '5,4');

    // Y Axis
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(4)
      .tickFormat((d) => `%${d}`);
    const yAxisG = g.append('g').call(yAxis);
    yAxisG.select('.domain').remove();
    yAxisG.selectAll('.tick line').remove();
    yAxisG
      .selectAll('.tick text')
      .attr('fill', '#94A3B8')
      .attr('font-size', '11px')
      .attr('font-family', 'JetBrains Mono, monospace');

    // X Axis
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(points.length - 1)
      .tickValues(points.map((p) => p.x))
      .tickFormat((d) => (Number(d) === 0 ? 'Başl.' : `${d}`));
    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis);
    xAxisG.select('.domain').attr('stroke', 'rgba(255,255,255,0.12)');
    xAxisG.selectAll('.tick line').attr('stroke', 'rgba(255,255,255,0.12)');
    xAxisG
      .selectAll('.tick text')
      .attr('fill', '#94A3B8')
      .attr('font-size', '11px')
      .attr('font-family', 'JetBrains Mono, monospace');

    // Vertical guide on active round
    if (selectedRound !== null) {
      const activeIdx = points.findIndex((p) => p.step?.roundIndex === selectedRound);
      if (activeIdx > 0) {
        const ax = xScale(points[activeIdx].x);
        g.append('line')
          .attr('x1', ax)
          .attr('x2', ax)
          .attr('y1', 0)
          .attr('y2', innerHeight)
          .attr('stroke', 'rgba(46,196,182,0.35)')
          .attr('stroke-width', 1.5);
      }
    }

    // Area under curve
    const areaGen = d3
      .area<ChartPoint>()
      .x((d) => xScale(d.x))
      .y0(innerHeight)
      .y1((d) => yScale(d.harmony))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'url(#qlove-harmony-area)')
      .attr('d', areaGen);

    // Main line path
    const lineGen = d3
      .line<ChartPoint>()
      .x((d) => xScale(d.x))
      .y((d) => yScale(d.harmony))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', '#2EC4B6')
      .attr('stroke-width', 2.75)
      .attr('stroke-linecap', 'round')
      .attr('d', lineGen);

    // Data points
    const nodeGroups = g
      .selectAll('g.harmony-node')
      .data(points)
      .enter()
      .append('g')
      .attr('class', 'harmony-node')
      .attr('transform', (d) => `translate(${xScale(d.x)},${yScale(d.harmony)})`)
      .style('cursor', (d) => (d.step ? 'pointer' : 'default'));

    // Outer highlight ring for selected round
    nodeGroups
      .filter((d) => d.step !== null && d.step.roundIndex === selectedRound)
      .append('circle')
      .attr('r', 10)
      .attr('fill', (d) => (d.step && d.step.delta > 0 ? 'rgba(46,196,182,0.22)' : 'rgba(244,96,54,0.22)'))
      .attr('stroke', (d) => (d.step && d.step.delta > 0 ? '#2EC4B6' : '#F46036'))
      .attr('stroke-width', 1.5);

    // Visible dot
    nodeGroups
      .append('circle')
      .attr('r', (d) => (d.step && d.step.roundIndex === selectedRound ? 5.5 : d.step ? 4.5 : 3.5))
      .attr('fill', (d) => {
        if (!d.step) return '#94A3B8';
        return d.step.delta > 0 ? '#2EC4B6' : '#F46036';
      })
      .attr('stroke', '#0F1115')
      .attr('stroke-width', 1.75);

    // Delta micro-labels on big jumps
    nodeGroups
      .filter((d) => d.step !== null && Math.abs(d.step.delta) >= 4)
      .append('text')
      .attr('y', (d) => (d.step && d.step.delta > 0 ? -11 : 17))
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('font-weight', '700')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill', (d) => (d.step && d.step.delta > 0 ? '#2EC4B6' : '#FDA4AF'))
      .text((d) => {
        if (!d.step) return '';
        return d.step.delta > 0 ? `+${d.step.delta}` : `${d.step.delta}`;
      });

    // Invisible generous hit target for easy hover/tap
    nodeGroups
      .filter((d) => d.step !== null)
      .append('circle')
      .attr('r', 16)
      .attr('fill', 'transparent')
      .on('mouseenter', (_event, d) => {
        if (d.step) setSelectedRound(d.step.roundIndex);
      })
      .on('click', (_event, d) => {
        if (d.step) setSelectedRound(d.step.roundIndex);
      });
  }, [points, width, initialHarmony, selectedRound]);

  if (history.length === 0) {
    return null;
  }

  return (
    <div className="pt-5 border-t border-white/8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-200 inline-flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#2EC4B6]" aria-hidden="true" />
            <span>Maç Boyunca Uyum Değişimi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Hangi soruların sizi yakınlaştırdığını görmek için noktalara dokun veya üzerine gel.
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2EC4B6]" />
            <span>Yakınlaştıran</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F46036]" />
            <span>Farklı Bakış</span>
          </span>
        </div>
      </div>

      {/* D3 Chart Container */}
      <div ref={containerRef} className="w-full rounded-xl bg-[#0F1115] border border-white/8 p-3">
        <svg ref={svgRef} className="w-full overflow-visible block" role="img" aria-label="Maç boyunca uyum skoru grafiği" />
      </div>

      {/* Quick Highlight Pills for Top Questions that Brought Them Closer */}
      {topCloserSteps.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">En çok yakınlaştıranlar:</span>
          {topCloserSteps.map((step) => {
            const active = selectedRound === step.roundIndex;
            return (
              <button
                key={step.roundIndex}
                type="button"
                onClick={() => setSelectedRound(step.roundIndex)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2EC4B6]/16 border-[#2EC4B6] text-white'
                    : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <InterestIcon interest={step.interest} className="w-3.5 h-3.5 text-[#2EC4B6]" />
                <span>Soru {step.roundIndex + 1}</span>
                <span className="font-mono-tabular font-bold text-[#2EC4B6]">+{step.delta}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Round Detail Card */}
      {activeStep && (
        <div className="rounded-xl bg-[#0F1115] border border-white/10 p-3.5 sm:p-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200">
              <span className="font-mono-tabular text-slate-400">Soru {activeStep.roundIndex + 1}</span>
              <span aria-hidden="true">·</span>
              <InterestIcon interest={activeStep.interest} className="w-3.5 h-3.5 text-[#F46036]" />
              <span>{activeStep.interestLabel}</span>
            </div>

            <span
              className={`text-xs font-mono-tabular font-bold ${
                activeStep.delta > 0 ? 'text-[#2EC4B6]' : 'text-[#FDA4AF]'
              }`}
            >
              %{activeStep.harmonyBefore} → %{activeStep.harmonyAfter} (
              {activeStep.delta > 0 ? `+${activeStep.delta}` : activeStep.delta})
            </span>
          </div>

          <p className="text-sm font-medium text-[#F4F1EA]">{activeStep.questionPrompt}</p>
          <p className="text-xs text-slate-300">{activeStep.clueText}</p>
        </div>
      )}
    </div>
  );
};
