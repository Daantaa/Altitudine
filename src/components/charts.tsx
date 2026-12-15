"use client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
} from "recharts";
export default function Charts({
  days,
  out,
  fleet,
}: {
  days: { day: string; requests: number }[];
  out: number;
  fleet: number;
}) {
  return (
    <div className="duo">
      <section className="panel">
        <h3>Cereri în ultimele 14 zile</h3>
        <p>Inclusiv astăzi · ora Chișinăului</p>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={days}>
            <XAxis dataKey="day" fontSize={11} />
            <YAxis width={32} allowDecimals={false} />
            <Tooltip />
            <Bar
              dataKey="requests"
              name="Cereri"
              fill="#1554cf"
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
        <details>
          <summary>Date pe zile</summary>
          {days.map((v) => (
            <p key={v.day}>
              {v.day} · {v.requests} cereri
            </p>
          ))}
        </details>
      </section>
      <section className="panel">
        <h3>Utilizarea flotei acum</h3>
        <p>
          {out} din {fleet} drone sunt predate clienților.
        </p>
        {fleet ? (
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie
                dataKey="value"
                innerRadius="56%"
                isAnimationActive={false}
                data={[
                  { name: "Predate", value: out, fill: "#1554cf" },
                  { name: "Nepredate", value: fleet - out, fill: "#dce4ee" },
                ]}
              />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p>Flota este goală.</p>
        )}
      </section>
    </div>
  );
}
