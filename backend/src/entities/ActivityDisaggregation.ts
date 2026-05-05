import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn
} from "typeorm";
import { LogframeNode } from "./LogframeNode";

@Entity("activity_disaggregations")
export class ActivityDisaggregation {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  nodeId: string;

  @ManyToOne(() => LogframeNode, { onDelete: "CASCADE" })
  @JoinColumn({ name: "nodeId" })
  node: LogframeNode;

  @Column({ type: "varchar", length: 100 })
  type: string; // GENDER, AGE, DISABILITY

  @Column({ type: "varchar", length: 100 })
  category: string; // MALE, FEMALE, <30, >30, VISUAL, etc.

  @Column({ type: "int", default: 0 })
  value: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
