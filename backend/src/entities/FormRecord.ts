import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  JoinColumn
} from "typeorm";
import { FormDefinition } from "./FormDefinition";
import { User } from "./User";
import { Project } from "./Project";

export enum RecordStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED"
}

@Entity("form_records")
export class FormRecord {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  formId: string;

  @ManyToOne(() => FormDefinition, (form) => form.records, { onDelete: "CASCADE" })
  @JoinColumn({ name: "formId" })
  form: FormDefinition;

  @Column({ nullable: true })
  projectId: string;

  @ManyToOne(() => Project, { onDelete: "SET NULL" })
  @JoinColumn({ name: "projectId" })
  project: Project;

  @Column({ type: "json" })
  data: Record<string, any>; // Key-value pairs of fieldId: value

  @Column({ nullable: true })
  submittedById: string;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "submittedById" })
  submittedBy: User;

  @Column({
    type: "enum",
    enum: RecordStatus,
    default: RecordStatus.PENDING
  })
  status: RecordStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
