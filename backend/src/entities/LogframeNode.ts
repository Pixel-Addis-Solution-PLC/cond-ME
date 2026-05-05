import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn, 
  ManyToOne, 
  OneToMany, 
  JoinColumn 
} from "typeorm";
import { Project } from "./Project";
import { Indicator } from "./Indicator";

export enum LogframeNodeType {
  GOAL = "GOAL",
  OUTCOME = "OUTCOME",
  OUTPUT = "OUTPUT",
  ACTIVITY = "ACTIVITY"
}

export enum MeasuringUnit {
  NUMBER = "NUMBER",
  PERCENTAGE = "PERCENTAGE",
  EVENT = "EVENT"
}

@Entity("logframe_nodes")
export class LogframeNode {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  projectId: string;

  @ManyToOne(() => Project, { onDelete: "CASCADE" })
  @JoinColumn({ name: "projectId", foreignKeyConstraintName: "FK_LOGFRAME_PROJECT" })
  project: Project;

  @Column({ nullable: true })
  parentId: string | null;

  @ManyToOne(() => LogframeNode, (node) => node.children, { onDelete: "CASCADE" })
  @JoinColumn({ name: "parentId", foreignKeyConstraintName: "FK_LOGFRAME_PARENT" })
  parent: LogframeNode;

  @OneToMany(() => LogframeNode, (node) => node.parent)
  children: LogframeNode[];

  @Column({
    type: "enum",
    enum: LogframeNodeType,
    default: LogframeNodeType.GOAL
  })
  type: LogframeNodeType;

  @Column({ type: "varchar", length: 50, nullable: true })
  code: string;

  @Column({ type: "text" })
  title: string;

  @Column({ type: "int", default: 0 })
  order: number;

  @OneToMany(() => Indicator, (indicator: any) => indicator.node)
  indicators: Indicator[];

  @OneToMany("ActivityDisaggregation", "node")
  disaggregations: any[];

  @OneToMany("AttendanceRecord", "node")
  attendanceRecords: any[];

  @Column({
    type: "enum",
    enum: MeasuringUnit,
    nullable: true
  })
  unit: MeasuringUnit;

  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true })
  targetValue: number;

  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true })
  actualValue: number;

  @Column({ type: "simple-json", nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
