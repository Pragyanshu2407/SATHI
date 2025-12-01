import React from 'react'
import CalendarHeatmap from 'react-calendar-heatmap'
import 'react-calendar-heatmap/dist/styles.css'
import { Tooltip } from 'react-tooltip'

interface HeatmapProps {
  values: { date: string; count: number }[]
}

const Heatmap: React.FC<HeatmapProps> = ({ values }) => {
  const today = new Date()
  
  // Shift date by days
  const shiftDate = (date: Date, numDays: number) => {
    const newDate = new Date(date)
    newDate.setDate(newDate.getDate() + numDays)
    return newDate
  }

  return (
    <div className="w-full overflow-x-auto">
      <CalendarHeatmap
        startDate={shiftDate(today, -365)}
        endDate={today}
        values={values}
        classForValue={(value) => {
          if (!value) {
            return 'color-empty'
          }
          return `color-scale-${Math.min(value.count, 4)}`
        }}
        tooltipDataAttrs={(value: { date: string; count: number } | null) => {
          if (!value || !value.date) {
            return { 'data-tooltip-content': 'No submissions' }
          }
          return {
            'data-tooltip-content': `${value.date}: ${value.count} submission${value.count !== 1 ? 's' : ''}`,
          }
        }}
        showWeekdayLabels={true}
      />
      <Tooltip id="heatmap-tooltip" />
      <style>{`
        .react-calendar-heatmap text {
          font-size: 10px;
          fill: #aaa;
        }
        .react-calendar-heatmap .color-empty {
          fill: #ebedf0;
        }
        .react-calendar-heatmap .color-scale-1 { fill: #d6e685; }
        .react-calendar-heatmap .color-scale-2 { fill: #8cc665; }
        .react-calendar-heatmap .color-scale-3 { fill: #44a340; }
        .react-calendar-heatmap .color-scale-4 { fill: #1e6823; }
        
        /* Dark mode support if needed */
        @media (prefers-color-scheme: dark) {
          .react-calendar-heatmap .color-empty { fill: #161b22; }
          .react-calendar-heatmap .color-scale-1 { fill: #0e4429; }
          .react-calendar-heatmap .color-scale-2 { fill: #006d32; }
          .react-calendar-heatmap .color-scale-3 { fill: #26a641; }
          .react-calendar-heatmap .color-scale-4 { fill: #39d353; }
        }
      `}</style>
    </div>
  )
}

export default Heatmap
