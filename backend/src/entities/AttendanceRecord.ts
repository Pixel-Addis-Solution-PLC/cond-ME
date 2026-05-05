import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn
} from "typeorm";
import { LogframeNode } from "./LogframeNode";

@Entity("attendance_records")
export class AttendanceRecord {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  nodeId: string;

  @ManyToOne(() => LogframeNode, { onDelete: "CASCADE" })
  @JoinColumn({ name: "nodeId" })
  node: LogframeNode;

  @Column({ type: "int" })
  no: number; // row number

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  signature: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  gender: string;

  @Column({ type: "int", nullable: true })
  age: number;

  @Column({ type: "varchar", length: 50, nullable: true })
  disabilityStatus: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  responsibility: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  email: string;

  @Column({ type: "varchar", length: 50, nullable: true })
  phone: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  organization: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  remark: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
