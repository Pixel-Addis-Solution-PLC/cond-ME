import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn
} from "typeorm";
import { AttendanceSession } from "./AttendanceSession";

@Entity("attendance_records")
export class AttendanceRecord {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar" })
  sessionId: string;

  @ManyToOne(() => AttendanceSession, (s) => s.records, { onDelete: "CASCADE" })
  @JoinColumn({ name: "sessionId" })
  session: AttendanceSession;

  @Column({ type: "int" })
  no: number; // row number

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "boolean", default: false })
  pen: boolean;

  @Column({ type: "boolean", default: false })
  noteBook: boolean;

  @Column({ type: "boolean", default: false })
  consentAccept: boolean;

  @Column({ type: "boolean", default: false })
  consentNotWilling: boolean;

  @Column({ type: "varchar", length: 500, nullable: true })
  signature: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  remark: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
