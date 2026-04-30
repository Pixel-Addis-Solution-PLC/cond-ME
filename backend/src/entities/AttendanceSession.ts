import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, OneToMany
} from "typeorm";
import { AttendanceRecord } from "./AttendanceRecord";

@Entity("attendance_sessions")
export class AttendanceSession {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 255 })
  title: string; // e.g. "5.9 Conduct Final Evaluation"

  @Column({ type: "varchar", length: 255, nullable: true })
  organization: string; // e.g. "Consortium of Networking and Development (COND)"

  @Column({ type: "varchar", length: 255, nullable: true })
  projectTitle: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  location: string; // e.g. "Bahir Dar"

  @Column({ type: "date" })
  date: Date;

  @OneToMany(() => AttendanceRecord, (r) => r.session, { cascade: true })
  records: AttendanceRecord[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
