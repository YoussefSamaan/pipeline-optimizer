export enum SolveMode {
    LP = "lp",
}

export enum SolveStatus {
    OPTIMAL = "optimal",
    FEASIBLE = "feasible",
    INFEASIBLE = "infeasible",
    UNBOUNDED = "unbounded",
    ERROR = "error",
}

export enum ObjectiveKind {
    MAX_PROFIT = "max_profit",
    // Not yet implemented.
    // MAX_SINK_CONSUMPTION = "max_sink_consumption",
    // MAX_PRODUCTION = "max_production",
    // MAX_PROCESS_RUNS = "max_process_runs",
    // MIN_COST = "min_cost",
    // MIN_TOTAL_PROCESS_RUNS = "min_total_process_runs",
}

export enum NodeType {
    SOURCE = "source",
    PROCESS = "process",
    SINK = "sink",
}

// Data structures
export interface SourceData {
    name?: string;
    commodity: string;
    supply_cap: number; // float ge=0
    unit_cost: number; // default 0.0
}

export interface SinkData {
    name?: string;
    commodity: string;
    demand_cap: number; // float ge=0
    unit_value: number; // default 0.0
    delivered_qty?: number; // Result: quantity delivered
}

export interface ProcessIO {
    commodity: string;
    qty: number; // float gt=0
}

export interface ProcessData {
    name?: string;
    inputs: ProcessIO[];
    outputs: ProcessIO[];
    run_cap?: number; // float ge=0, optional
    run_cost: number; // default 0.0
    run_qty?: number; // Result: quantity run
}

export interface NodeSpec {
    id: string;
    type: NodeType;
    name?: string;

    // Optional fields based on type
    source?: SourceData;
    sink?: SinkData;
    process?: ProcessData;
}

export interface EdgeSpec {
    id: string;
    u: string; // source node id
    v: string; // target node id

    commodity: string;
    cap?: number; // float ge=0, optional
    unit_cost: number; // default 0.0
    flow?: number; // Result: flow quantity
}

export interface SolveObjective {
    kind: ObjectiveKind;
    sink_node_id?: string;
}

export interface SolveOptions {
    mode: SolveMode;
    objective: SolveObjective;
}

export interface SolveRequest {
    nodes: NodeSpec[];
    edges: EdgeSpec[];
    options: SolveOptions;
}

export interface TightConstraint {
    name: string;
    slack: number;
}

export interface SolveResult {
    status: SolveStatus;
    objective_value?: number | null;

    edge_flows: Record<string, number>;
    process_runs: Record<string, number>;
    sink_delivered: Record<string, number>;

    tight_constraints: TightConstraint[];
    message?: string;
}
