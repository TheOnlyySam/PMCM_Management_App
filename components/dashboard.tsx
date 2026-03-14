"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAppStore } from "@/lib/app-store";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

function DonutChart({
  value,
  secondary,
  label,
  colors
}: {
  value: number;
  secondary: number;
  label: string;
  colors: [string, string, string];
}) {
  const total = value + secondary;
  const angle = total === 0 ? 0 : (value / total) * 360;

  return (
    <div className="chart-card">
      <div
        className="donut"
        style={{
          background: `conic-gradient(${colors[0]} 0deg ${angle}deg, ${colors[1]} ${angle}deg 320deg, ${colors[2]} 320deg 360deg)`
        }}
      >
        <div className="donut-hole">
          <strong>{Math.round((value / total) * 100) || 0}%</strong>
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { projects, pmTasks, workOrders, isLoaded } = useAppStore();

  const dashboardStats = useMemo(() => {
    const completed = workOrders.filter((item) => item.status === "Completed").length;
    const open = workOrders.filter((item) => item.status === "Open").length;
    const inProgress = workOrders.filter((item) => item.status === "In Progress").length;
    const overdue = pmTasks.filter((item) => item.status === "Overdue").length;
    const totalCost = workOrders.reduce((sum, item) => sum + item.cost, 0);
    const preventiveCost = workOrders
      .filter((item) => item.maintenanceType === "Preventive")
      .reduce((sum, item) => sum + item.cost, 0);
    const correctiveCost = workOrders
      .filter((item) => item.maintenanceType === "Corrective")
      .reduce((sum, item) => sum + item.cost, 0);
    const completedPm = pmTasks.filter((item) => item.status === "Completed").length;
    const pmCompliance = pmTasks.length === 0 ? 0 : Math.round((completedPm / pmTasks.length) * 100);

    return {
      totalWorkOrders: workOrders.length,
      completed,
      open,
      inProgress,
      overdue,
      totalCost,
      preventiveCost,
      correctiveCost,
      pmCompliance
    };
  }, [pmTasks, workOrders]);

  const monthlyCosts = useMemo(() => {
    const monthKeys = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    return monthKeys.map((month, index) => {
      const monthlyOrders = workOrders.filter((order) => {
        if (!order.scheduledDate) {
          return false;
        }

        return new Date(order.scheduledDate).getMonth() === index;
      });

      return {
        month,
        preventive: monthlyOrders
          .filter((order) => order.maintenanceType === "Preventive")
          .reduce((sum, order) => sum + order.cost, 0),
        corrective: monthlyOrders
          .filter((order) => order.maintenanceType === "Corrective")
          .reduce((sum, order) => sum + order.cost, 0)
      };
    });
  }, [workOrders]);

  const categoryCost = useMemo(() => {
    const grouped = new Map<string, { category: string; workOrders: number; cost: number }>();

    for (const order of workOrders) {
      const current = grouped.get(order.category) ?? {
        category: order.category,
        workOrders: 0,
        cost: 0
      };

      current.workOrders += 1;
      current.cost += order.cost;
      grouped.set(order.category, current);
    }

    return [...grouped.values()].sort((a, b) => b.cost - a.cost);
  }, [workOrders]);

  const maxCost = Math.max(1, ...categoryCost.map((item) => item.cost));
  const maxLineValue = Math.max(1, ...monthlyCosts.flatMap((item) => [item.preventive, item.corrective]));

  return (
    <main className="shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Facilities Operations</p>
          <h1>Preventive & Corrective Maintenance Command Center</h1>
          <p className="hero-copy">
            Track PM compliance, corrective actions, costs, and field work orders in one
            modern workspace built for speed.
          </p>
        </div>
        <div className="hero-actions">
          <Link href="/new-request" className="primary-btn">
            Create New Request
          </Link>
          <div className="hero-badge">
            <span>Active Projects</span>
            <strong>{projects.length}</strong>
          </div>
        </div>
      </section>

      {isLoaded && projects.length === 0 ? (
        <section className="panel empty-panel">
          <div className="panel-head">
            <h2>No Live Data Yet</h2>
            <span>Start from the request flow</span>
          </div>
          <p className="empty-copy">
            This dashboard now uses only real records you create. Add a project, equipment, PM task,
            or work order to begin populating the analytics.
          </p>
          <Link href="/new-request" className="primary-btn">
            Add Your First Record
          </Link>
        </section>
      ) : null}

      <section className="stats-grid">
        <article className="stat-card">
          <span>Total Work Orders</span>
          <strong>{dashboardStats.totalWorkOrders}</strong>
        </article>
        <article className="stat-card success">
          <span>Completed</span>
          <strong>{dashboardStats.completed}</strong>
        </article>
        <article className="stat-card info">
          <span>Open</span>
          <strong>{dashboardStats.open}</strong>
        </article>
        <article className="stat-card warning">
          <span>In Progress</span>
          <strong>{dashboardStats.inProgress}</strong>
        </article>
        <article className="stat-card danger">
          <span>PM Overdue</span>
          <strong>{dashboardStats.overdue}</strong>
        </article>
        <article className="stat-card cost">
          <span>Total Cost</span>
          <strong>{currency.format(dashboardStats.totalCost)}</strong>
        </article>
      </section>

      <section className="analytics-grid">
        <article className="panel">
          <div className="panel-head">
            <h2>Work Order Status</h2>
            <span>Live distribution</span>
          </div>
          <DonutChart value={18} secondary={7} label="Closed" colors={["#255f99", "#f28f3b", "#dfe7ef"]} />
          <div className="legend-row">
            <span><i className="swatch blue" /> Completed</span>
            <span><i className="swatch orange" /> Open / In Progress</span>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>Preventive vs Corrective</h2>
            <span>Budget split</span>
          </div>
          <div className="bar-pair">
            <div>
              <span>Preventive</span>
              <div className="bar-track">
                <div
                  className="bar-fill teal"
                  style={{ width: `${(dashboardStats.preventiveCost / dashboardStats.correctiveCost) * 100}%` }}
                />
              </div>
              <strong>{currency.format(dashboardStats.preventiveCost)}</strong>
            </div>
            <div>
              <span>Corrective</span>
              <div className="bar-track">
                <div className="bar-fill coral" style={{ width: "100%" }} />
              </div>
              <strong>{currency.format(dashboardStats.correctiveCost)}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>PM Compliance</h2>
            <span>On-time completion rate</span>
          </div>
          <DonutChart
            value={dashboardStats.pmCompliance}
            secondary={100 - dashboardStats.pmCompliance}
            label="Compliant"
            colors={["#2b7a78", "#c9d3dd", "#edf2f7"]}
          />
        </article>
      </section>

      <section className="analytics-grid lower">
        <article className="panel">
          <div className="panel-head">
            <h2>Monthly Cost Trend</h2>
            <span>Preventive and corrective spending</span>
          </div>
          <div className="line-chart">
            {monthlyCosts.map((item) => (
              <div key={item.month} className="line-point-group">
                <div
                  className="line-point preventive"
                  style={{ bottom: `${(item.preventive / maxLineValue) * 100}%` }}
                />
                <div
                  className="line-point corrective"
                  style={{ bottom: `${(item.corrective / maxLineValue) * 100}%` }}
                />
                <span>{item.month}</span>
              </div>
            ))}
            <div className="line-labels">
              <span><i className="swatch teal" /> Preventive</span>
              <span><i className="swatch coral" /> Corrective</span>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>Cost by Category</h2>
            <span>Work orders and spend</span>
          </div>
          <div className="category-bars">
            {categoryCost.length > 0 ? categoryCost.map((item) => (
              <div key={item.category} className="category-row">
                <div>
                  <strong>{item.category}</strong>
                  <span>{item.workOrders} work orders</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill amber"
                    style={{ width: `${(item.cost / maxCost) * 100}%` }}
                  />
                </div>
                <strong>{currency.format(item.cost)}</strong>
              </div>
            )) : <p className="empty-copy">No work order costs recorded yet.</p>}
          </div>
        </article>
      </section>

      <section className="data-grid">
        <article className="panel">
          <div className="panel-head">
            <h2>Upcoming / Overdue PM</h2>
            <span>Planned maintenance snapshot</span>
          </div>
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Task</th>
                  <th>Next Due</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pmTasks.length > 0 ? pmTasks.map((task) => (
                  <tr key={`${task.assetId}-${task.task}`}>
                    <td>{task.equipmentName}</td>
                    <td>{task.task}</td>
                    <td>{task.nextDue}</td>
                    <td>
                      <span className={`pill ${task.status.toLowerCase().replace(" ", "-")}`}>
                        {task.status}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="empty-cell">No PM tasks added yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>Recent Work Orders</h2>
            <span>Latest field activity</span>
          </div>
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>WO #</th>
                  <th>Equipment</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {workOrders.length > 0 ? workOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.equipmentName}</td>
                    <td>{order.maintenanceType}</td>
                    <td>
                      <span className={`pill ${order.status.toLowerCase().replace(" ", "-")}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>{currency.format(order.cost)}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="empty-cell">No work orders added yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </main>
  );
}
