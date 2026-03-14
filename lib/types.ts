export type Project = {
  id: string;
  name: string;
  location: string;
  manager: string;
  budget: number;
};

export type Equipment = {
  id: string;
  name: string;
  category: string;
  location: string;
  status: "Active" | "Monitoring" | "Critical";
  vendor: string;
  serialNumber: string;
  installDate: string;
  projectId: string;
};

export type PmTask = {
  assetId: string;
  equipmentName: string;
  task: string;
  category: string;
  frequency: string;
  lastCompleted: string;
  nextDue: string;
  status: "On Track" | "Due Soon" | "Overdue" | "Completed";
  assignedTo: string;
  daysUntilDue: number;
  projectId: string;
};

export type WorkOrder = {
  id: string;
  raisedDate: string;
  assetId: string;
  equipmentName: string;
  category: string;
  maintenanceType: "Preventive" | "Corrective";
  priority: "Low" | "Medium" | "High" | "Critical";
  description: string;
  assignedTo: string;
  status: "Open" | "In Progress" | "Completed";
  scheduledDate: string;
  completionDate?: string;
  cost: number;
  remarks: string;
  projectId: string;
};
