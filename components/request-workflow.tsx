"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAppStore } from "@/lib/app-store";
import type { Equipment, PmTask, WorkOrder } from "@/lib/types";

const newEquipmentTemplate = {
  name: "",
  category: "HVAC",
  location: "",
  vendor: "",
  serialNumber: "",
  installDate: "",
  status: "Active" as Equipment["status"]
};

const newTaskTemplate = {
  task: "",
  category: "HVAC",
  frequency: "Monthly",
  lastCompleted: "",
  nextDue: "",
  assignedTo: "",
  status: "On Track" as PmTask["status"]
};

const newOrderTemplate = {
  description: "",
  maintenanceType: "Preventive" as WorkOrder["maintenanceType"],
  priority: "Medium" as WorkOrder["priority"],
  assignedTo: "",
  status: "Open" as WorkOrder["status"],
  scheduledDate: "",
  completionDate: "",
  cost: 0,
  remarks: ""
};

const newProjectTemplate = {
  name: "",
  location: "",
  manager: "",
  budget: ""
};

function escapeHtml(value: string | number | undefined) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function RequestWorkflow() {
  const store = useAppStore();
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedEquipmentId, setSelectedEquipmentId] = useState("");
  const [projectDraft, setProjectDraft] = useState(newProjectTemplate);
  const [equipmentDraft, setEquipmentDraft] = useState(newEquipmentTemplate);
  const [taskDraft, setTaskDraft] = useState(newTaskTemplate);
  const [orderDraft, setOrderDraft] = useState(newOrderTemplate);
  const [step, setStep] = useState(1);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [isExporting, setIsExporting] = useState<number | null>(null);

  const selectedProject = useMemo(
    () => store.projects.find((project) => project.id === selectedProjectId),
    [selectedProjectId, store.projects]
  );

  const equipmentOptions = useMemo(
    () => store.equipment.filter((item) => item.projectId === selectedProjectId),
    [selectedProjectId, store.equipment]
  );

  const selectedEquipment = useMemo(
    () => equipmentOptions.find((item) => item.id === selectedEquipmentId),
    [equipmentOptions, selectedEquipmentId]
  );

  const projectEquipment = useMemo(
    () => store.pmTasks.filter((task) => task.assetId === selectedEquipmentId),
    [selectedEquipmentId, store.pmTasks]
  );

  const projectOrders = useMemo(
    () => store.workOrders.filter((order) => order.assetId === selectedEquipmentId),
    [selectedEquipmentId, store.workOrders]
  );

  useEffect(() => {
    if (!selectedProjectId && store.projects[0]) {
      setSelectedProjectId(store.projects[0].id);
    }
  }, [selectedProjectId, store.projects]);

  useEffect(() => {
    if (!selectedProjectId) {
      setSelectedEquipmentId("");
      return;
    }

    if (!equipmentOptions.find((item) => item.id === selectedEquipmentId)) {
      setSelectedEquipmentId(equipmentOptions[0]?.id ?? "");
    }
  }, [equipmentOptions, selectedEquipmentId, selectedProjectId]);

  const handleAddProject = () => {
    if (!projectDraft.name.trim() || !projectDraft.location.trim() || !projectDraft.manager.trim()) {
      return;
    }

    const nextProject = store.addProject({
      name: projectDraft.name.trim(),
      location: projectDraft.location.trim(),
      manager: projectDraft.manager.trim(),
      budget: Number(projectDraft.budget || 0)
    });

    setSelectedProjectId(nextProject.id);
    setProjectDraft(newProjectTemplate);
  };

  const handleAddEquipment = (event: FormEvent) => {
    event.preventDefault();

    if (!selectedProjectId || !equipmentDraft.name || !equipmentDraft.location || !equipmentDraft.installDate) {
      return;
    }

    const nextEquipment = store.addEquipment({
      ...equipmentDraft,
      projectId: selectedProjectId
    });

    setSelectedEquipmentId(nextEquipment.id);
    setEquipmentDraft(newEquipmentTemplate);
    setShowEquipmentModal(false);
  };

  const handleAddTask = (event: FormEvent) => {
    event.preventDefault();

    if (!selectedProjectId || !selectedEquipment || !taskDraft.task || !taskDraft.nextDue) {
      return;
    }

    const dueDate = new Date(taskDraft.nextDue);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    store.addPmTask({
      assetId: selectedEquipment.id,
      equipmentName: selectedEquipment.name,
      projectId: selectedProjectId,
      daysUntilDue,
      ...taskDraft
    });

    setTaskDraft(newTaskTemplate);
  };

  const handleAddOrder = (event: FormEvent) => {
    event.preventDefault();

    if (!selectedProjectId || !selectedEquipment || !orderDraft.description || !orderDraft.scheduledDate) {
      return;
    }

    store.addWorkOrder({
      id: `WO-${1000 + store.workOrders.length + 1}`,
      raisedDate: new Date().toISOString().slice(0, 10),
      assetId: selectedEquipment.id,
      equipmentName: selectedEquipment.name,
      category: selectedEquipment.category,
      projectId: selectedProjectId,
      ...orderDraft,
      cost: Number(orderDraft.cost)
    });

    setOrderDraft(newOrderTemplate);
  };

  const buildExportMarkup = (stepNumber: number) => {
    const projectName = selectedProject?.name ?? "Unassigned Project";
    const equipmentName = selectedEquipment?.name ?? "No Equipment Selected";
    const generatedAt = new Date().toLocaleString();

    const exportStyles = `
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; background: #efe8dc; color: #14212b; font-family: "Segoe UI", Arial, sans-serif; padding: 28px; }
        .report { max-width: 980px; margin: 0 auto; background: #fffdfa; border-radius: 28px; overflow: hidden; box-shadow: 0 20px 60px rgba(21, 58, 91, 0.14); border: 1px solid #e5ddd0; }
        .report-header { padding: 28px 32px; background: linear-gradient(135deg, #153a5b, #1f6e68); color: white; }
        .report-header h1 { margin: 0 0 8px; font-size: 30px; line-height: 1.05; }
        .report-header p { margin: 0; color: rgba(255,255,255,0.84); line-height: 1.6; }
        .meta { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; padding: 22px 32px 10px; }
        .meta-card, .card { padding: 14px 16px; border-radius: 18px; background: #f5f1e8; border: 1px solid #eadfcd; }
        .content { padding: 18px 32px 32px; }
        .meta-card span, .card span { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6d7886; margin-bottom: 6px; }
        .meta-card strong, .card strong { display: block; font-size: 16px; line-height: 1.4; color: #153a5b; }
        h2 { margin: 0 0 12px; font-size: 20px; color: #153a5b; }
        .lead { margin: 0 0 18px; color: #536172; line-height: 1.65; }
        .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; overflow: hidden; border-radius: 18px; border: 1px solid #e8dece; }
        th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid #eee5d8; font-size: 13px; vertical-align: top; }
        th { background: #153a5b; color: white; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; }
        tr:nth-child(even) td { background: #fcfaf5; }
        .pill { display: inline-block; padding: 6px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
        .open { background: #dce8f5; color: #255f99; }
        .completed, .on-track { background: #def3e4; color: #16783d; }
        .in-progress, .due-soon { background: #fde9cf; color: #ad6700; }
        .overdue, .critical { background: #f8ddd6; color: #b5412b; }
        .footer { padding: 0 32px 28px; color: #7b8794; font-size: 12px; }
      </style>
    `;

    const meta = `
      <section class="meta">
        <div class="meta-card"><span>Project</span><strong>${escapeHtml(projectName)}</strong></div>
        <div class="meta-card"><span>Equipment</span><strong>${escapeHtml(equipmentName)}</strong></div>
        <div class="meta-card"><span>Step</span><strong>Step ${stepNumber}</strong></div>
        <div class="meta-card"><span>Generated</span><strong>${escapeHtml(generatedAt)}</strong></div>
      </section>
    `;

    if (stepNumber === 1) {
      return `${exportStyles}<div class="report"><header class="report-header"><h1>Equipment Register Report</h1><p>Selected asset details for maintenance planning, project setup, and work order readiness.</p></header>${meta}<section class="content"><h2>Asset Overview</h2><p class="lead">This export captures the selected equipment and its basic operational profile.</p><div class="grid"><div class="card"><span>Asset ID</span><strong>${escapeHtml(selectedEquipment?.id)}</strong></div><div class="card"><span>Status</span><strong>${escapeHtml(selectedEquipment?.status)}</strong></div><div class="card"><span>Category</span><strong>${escapeHtml(selectedEquipment?.category)}</strong></div><div class="card"><span>Location</span><strong>${escapeHtml(selectedEquipment?.location)}</strong></div><div class="card"><span>Vendor</span><strong>${escapeHtml(selectedEquipment?.vendor)}</strong></div><div class="card"><span>Install Date</span><strong>${escapeHtml(selectedEquipment?.installDate)}</strong></div></div></section><div class="footer">PMCM Management App export</div></div>`;
    }

    if (stepNumber === 2) {
      const rows = projectEquipment
        .map(
          (task) => `<tr><td>${escapeHtml(task.assetId)}</td><td>${escapeHtml(task.task)}</td><td>${escapeHtml(task.category)}</td><td>${escapeHtml(task.frequency)}</td><td>${escapeHtml(task.nextDue)}</td><td><span class="pill ${task.status.toLowerCase().replace(" ", "-")}">${escapeHtml(task.status)}</span></td><td>${escapeHtml(task.assignedTo)}</td></tr>`
        )
        .join("");

      return `${exportStyles}<div class="report"><header class="report-header"><h1>Preventive Maintenance Schedule</h1><p>Planned maintenance calendar and compliance tracking for the selected equipment.</p></header>${meta}<section class="content"><h2>PM Task Register</h2><p class="lead">Tasks are organized by next due date, frequency, and execution readiness.</p><table><thead><tr><th>Asset</th><th>Task</th><th>Category</th><th>Frequency</th><th>Next Due</th><th>Status</th><th>Assigned To</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No PM tasks available for this equipment.</td></tr>'}</tbody></table></section><div class="footer">PMCM Management App export</div></div>`;
    }

    const rows = projectOrders
      .map(
        (order) => `<tr><td>${escapeHtml(order.id)}</td><td>${escapeHtml(order.maintenanceType)}</td><td><span class="pill ${order.priority.toLowerCase()}">${escapeHtml(order.priority)}</span></td><td><span class="pill ${order.status.toLowerCase().replace(" ", "-")}">${escapeHtml(order.status)}</span></td><td>${escapeHtml(order.scheduledDate)}</td><td>$${escapeHtml(order.cost.toLocaleString())}</td><td>${escapeHtml(order.remarks)}</td></tr>`
      )
      .join("");

    return `${exportStyles}<div class="report"><header class="report-header"><h1>Maintenance Work Order Log</h1><p>Execution log for preventive and corrective maintenance actions, priorities, and cost control.</p></header>${meta}<section class="content"><h2>Work Order Details</h2><p class="lead">Use this report as a field-ready handoff, progress snapshot, or project record.</p><table><thead><tr><th>WO #</th><th>Type</th><th>Priority</th><th>Status</th><th>Scheduled</th><th>Cost</th><th>Remarks</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No work orders available for this equipment.</td></tr>'}</tbody></table></section><div class="footer">PMCM Management App export</div></div>`;
  };

  const exportStepToPdf = async (stepNumber: number) => {
    if (typeof window === "undefined") {
      return;
    }

    setIsExporting(stepNumber);

    try {
      const printWindow = window.open("", "_blank", "width=1200,height=900");
      if (!printWindow) {
        return;
      }

      printWindow.document.write(`<html><head><title>PMCM Step ${stepNumber}</title></head><body>${buildExportMarkup(stepNumber)}</body></html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <main className="shell">
      <section className="hero-panel compact">
        <div>
          <p className="eyebrow">New Request</p>
          <h1>Build a maintenance request in guided steps</h1>
          <p className="hero-copy">
            Start with the project, attach or create equipment, define the PM schedule, then
            record maintenance work orders with exportable reports.
          </p>
        </div>
        <div className="hero-actions">
          <Link href="/" className="ghost-btn">
            Back to Dashboard
          </Link>
        </div>
      </section>

      {!store.isLoaded ? (
        <section className="panel empty-panel">
          <p className="empty-copy">Loading your maintenance records...</p>
        </section>
      ) : null}

      <section className="panel project-panel">
        <div className="panel-head">
          <h2>Project Selection</h2>
          <span>Select existing or add new</span>
        </div>
        <div className="project-toolbar project-toolbar-wide">
          <label>
            Project
            <select value={selectedProjectId} onChange={(event) => setSelectedProjectId(event.target.value)}>
              <option value="">Select a project</option>
              {store.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Project Name
            <input
              value={projectDraft.name}
              onChange={(event) => setProjectDraft((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Airport Utilities Block"
            />
          </label>
          <label>
            Location
            <input
              value={projectDraft.location}
              onChange={(event) => setProjectDraft((current) => ({ ...current, location: event.target.value }))}
              placeholder="e.g. Baghdad"
            />
          </label>
          <label>
            Manager
            <input
              value={projectDraft.manager}
              onChange={(event) => setProjectDraft((current) => ({ ...current, manager: event.target.value }))}
              placeholder="Project manager"
            />
          </label>
          <label>
            Budget
            <input
              type="number"
              value={projectDraft.budget}
              onChange={(event) => setProjectDraft((current) => ({ ...current, budget: event.target.value }))}
              placeholder="0"
            />
          </label>
          <div className="project-action">
            <button type="button" className="secondary-btn" onClick={handleAddProject}>
              Add Project
            </button>
          </div>
        </div>
        {selectedProject ? (
          <div className="project-summary">
            <div>
              <span>Site</span>
              <strong>{selectedProject.location}</strong>
            </div>
            <div>
              <span>Manager</span>
              <strong>{selectedProject.manager}</strong>
            </div>
            <div>
              <span>Budget</span>
              <strong>${selectedProject.budget.toLocaleString()}</strong>
            </div>
          </div>
        ) : (
          <p className="empty-copy">Create your first project to start entering real maintenance data.</p>
        )}
      </section>

      <section className="stepper">
        {[1, 2, 3].map((item) => (
          <button
            key={item}
            type="button"
            className={item === step ? "step-chip active" : "step-chip"}
            onClick={() => setStep(item)}
          >
            Step {item}
          </button>
        ))}
      </section>

      <section className={`panel workflow-step ${step === 1 ? "active-step" : ""}`}>
        <div className="panel-head">
          <h2>Step 1: Equipment Register</h2>
          <span>Select real project equipment or create it first</span>
        </div>
        <div className="two-column">
          <div className="stack">
            <label>
              Equipment
              <select value={selectedEquipmentId} onChange={(event) => setSelectedEquipmentId(event.target.value)} disabled={!selectedProjectId}>
                <option value="">Select equipment</option>
                {equipmentOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} - {item.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="primary-btn" onClick={() => setShowEquipmentModal(true)} disabled={!selectedProjectId}>
              Add New Equipment
            </button>
            <button type="button" className="ghost-btn" onClick={() => exportStepToPdf(1)} disabled={isExporting === 1 || !selectedEquipment}>
              {isExporting === 1 ? "Exporting..." : "Export Step 1 as PDF"}
            </button>
          </div>
          {selectedEquipment ? (
            <div className="info-card">
              <div className="info-grid">
                <div><span>Asset ID</span><strong>{selectedEquipment.id}</strong></div>
                <div><span>Status</span><strong>{selectedEquipment.status}</strong></div>
                <div><span>Category</span><strong>{selectedEquipment.category}</strong></div>
                <div><span>Location</span><strong>{selectedEquipment.location}</strong></div>
                <div><span>Vendor</span><strong>{selectedEquipment.vendor}</strong></div>
                <div><span>Install Date</span><strong>{selectedEquipment.installDate}</strong></div>
              </div>
            </div>
          ) : (
            <div className="info-card">
              <p className="empty-copy">No equipment selected yet. Add equipment under the chosen project.</p>
            </div>
          )}
        </div>
      </section>

      <section className={`panel workflow-step ${step === 2 ? "active-step" : ""}`}>
        <div className="panel-head">
          <h2>Step 2: Preventive Maintenance Schedule</h2>
          <span>Add live PM tasks for the selected equipment</span>
        </div>
        <div className="two-column">
          <form className="form-grid" onSubmit={handleAddTask}>
            <label>
              PM Task
              <input value={taskDraft.task} onChange={(event) => setTaskDraft((current) => ({ ...current, task: event.target.value }))} placeholder="Filter replacement and coil cleaning" />
            </label>
            <label>
              Category
              <select value={taskDraft.category} onChange={(event) => setTaskDraft((current) => ({ ...current, category: event.target.value }))}>
                <option>HVAC</option>
                <option>Electrical</option>
                <option>Plumbing</option>
                <option>Fire System</option>
                <option>Elevator</option>
              </select>
            </label>
            <label>
              Frequency
              <select value={taskDraft.frequency} onChange={(event) => setTaskDraft((current) => ({ ...current, frequency: event.target.value }))}>
                <option>Weekly</option>
                <option>Monthly</option>
                <option>Quarterly</option>
                <option>Semi-Annual</option>
                <option>Annual</option>
              </select>
            </label>
            <label>
              Last Completed
              <input type="date" value={taskDraft.lastCompleted} onChange={(event) => setTaskDraft((current) => ({ ...current, lastCompleted: event.target.value }))} />
            </label>
            <label>
              Next Due
              <input type="date" value={taskDraft.nextDue} onChange={(event) => setTaskDraft((current) => ({ ...current, nextDue: event.target.value }))} />
            </label>
            <label>
              Assigned To
              <input value={taskDraft.assignedTo} onChange={(event) => setTaskDraft((current) => ({ ...current, assignedTo: event.target.value }))} placeholder="Technician or vendor" />
            </label>
            <label>
              Status
              <select value={taskDraft.status} onChange={(event) => setTaskDraft((current) => ({ ...current, status: event.target.value as PmTask["status"] }))}>
                <option>On Track</option>
                <option>Due Soon</option>
                <option>Overdue</option>
                <option>Completed</option>
              </select>
            </label>
            <button type="submit" className="primary-btn" disabled={!selectedEquipment}>Add PM Task</button>
            <button type="button" className="ghost-btn" onClick={() => exportStepToPdf(2)} disabled={isExporting === 2 || !selectedEquipment}>
              {isExporting === 2 ? "Exporting..." : "Export Step 2 as PDF"}
            </button>
          </form>
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Task</th>
                  <th>Frequency</th>
                  <th>Next Due</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {projectEquipment.length > 0 ? projectEquipment.map((task) => (
                  <tr key={`${task.assetId}-${task.task}-${task.nextDue}`}>
                    <td>{task.assetId}</td>
                    <td>{task.task}</td>
                    <td>{task.frequency}</td>
                    <td>{task.nextDue}</td>
                    <td><span className={`pill ${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span></td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="empty-cell">No PM tasks added for this equipment yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className={`panel workflow-step ${step === 3 ? "active-step" : ""}`}>
        <div className="panel-head">
          <h2>Step 3: Maintenance Work Order Log</h2>
          <span>Record only live field work for the selected equipment</span>
        </div>
        <div className="two-column">
          <form className="form-grid" onSubmit={handleAddOrder}>
            <label>
              Description
              <input value={orderDraft.description} onChange={(event) => setOrderDraft((current) => ({ ...current, description: event.target.value }))} placeholder="Describe the issue or preventive task" />
            </label>
            <label>
              Maintenance Type
              <select value={orderDraft.maintenanceType} onChange={(event) => setOrderDraft((current) => ({ ...current, maintenanceType: event.target.value as WorkOrder["maintenanceType"] }))}>
                <option>Preventive</option>
                <option>Corrective</option>
              </select>
            </label>
            <label>
              Priority
              <select value={orderDraft.priority} onChange={(event) => setOrderDraft((current) => ({ ...current, priority: event.target.value as WorkOrder["priority"] }))}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </label>
            <label>
              Assigned To
              <input value={orderDraft.assignedTo} onChange={(event) => setOrderDraft((current) => ({ ...current, assignedTo: event.target.value }))} placeholder="Technician, team, or vendor" />
            </label>
            <label>
              Status
              <select value={orderDraft.status} onChange={(event) => setOrderDraft((current) => ({ ...current, status: event.target.value as WorkOrder["status"] }))}>
                <option>Open</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </label>
            <label>
              Scheduled Date
              <input type="date" value={orderDraft.scheduledDate} onChange={(event) => setOrderDraft((current) => ({ ...current, scheduledDate: event.target.value }))} />
            </label>
            <label>
              Completion Date
              <input type="date" value={orderDraft.completionDate} onChange={(event) => setOrderDraft((current) => ({ ...current, completionDate: event.target.value }))} />
            </label>
            <label>
              Cost
              <input type="number" value={orderDraft.cost} onChange={(event) => setOrderDraft((current) => ({ ...current, cost: Number(event.target.value) }))} />
            </label>
            <label className="full-span">
              Remarks
              <textarea rows={4} value={orderDraft.remarks} onChange={(event) => setOrderDraft((current) => ({ ...current, remarks: event.target.value }))} placeholder="Parts ordered, follow-up needs, root cause, completion notes..." />
            </label>
            <button type="submit" className="primary-btn" disabled={!selectedEquipment}>Add Work Order</button>
            <button type="button" className="ghost-btn" onClick={() => exportStepToPdf(3)} disabled={isExporting === 3 || !selectedEquipment}>
              {isExporting === 3 ? "Exporting..." : "Export Step 3 as PDF"}
            </button>
          </form>
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>WO #</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Scheduled</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {projectOrders.length > 0 ? projectOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.maintenanceType}</td>
                    <td>{order.priority}</td>
                    <td><span className={`pill ${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</span></td>
                    <td>{order.scheduledDate}</td>
                    <td>${order.cost.toLocaleString()}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={6} className="empty-cell">No work orders added for this equipment yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {showEquipmentModal ? (
        <div className="modal-backdrop" onClick={() => setShowEquipmentModal(false)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="panel-head">
              <h2>Add New Equipment</h2>
              <span>Create without leaving the page</span>
            </div>
            <form className="form-grid" onSubmit={handleAddEquipment}>
              <label>
                Equipment Name
                <input value={equipmentDraft.name} onChange={(event) => setEquipmentDraft((current) => ({ ...current, name: event.target.value }))} />
              </label>
              <label>
                Category
                <select value={equipmentDraft.category} onChange={(event) => setEquipmentDraft((current) => ({ ...current, category: event.target.value }))}>
                  <option>HVAC</option>
                  <option>Electrical</option>
                  <option>Plumbing</option>
                  <option>Fire System</option>
                  <option>Elevator</option>
                </select>
              </label>
              <label>
                Location
                <input value={equipmentDraft.location} onChange={(event) => setEquipmentDraft((current) => ({ ...current, location: event.target.value }))} />
              </label>
              <label>
                Vendor / Supplier
                <input value={equipmentDraft.vendor} onChange={(event) => setEquipmentDraft((current) => ({ ...current, vendor: event.target.value }))} />
              </label>
              <label>
                Serial Number
                <input value={equipmentDraft.serialNumber} onChange={(event) => setEquipmentDraft((current) => ({ ...current, serialNumber: event.target.value }))} />
              </label>
              <label>
                Install Date
                <input type="date" value={equipmentDraft.installDate} onChange={(event) => setEquipmentDraft((current) => ({ ...current, installDate: event.target.value }))} />
              </label>
              <label>
                Status
                <select value={equipmentDraft.status} onChange={(event) => setEquipmentDraft((current) => ({ ...current, status: event.target.value as Equipment["status"] }))}>
                  <option>Active</option>
                  <option>Monitoring</option>
                  <option>Critical</option>
                </select>
              </label>
              <div className="modal-actions">
                <button type="submit" className="primary-btn">Save Equipment</button>
                <button type="button" className="ghost-btn" onClick={() => setShowEquipmentModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
