import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn
} from "typeorm";
import { Project } from "./Project";
import { FormRecord } from "./FormRecord";

export enum FormStatus {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
  ARCHIVED = "ARCHIVED"
}

@Entity("form_definitions")
export class FormDefinition {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  title: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "json" })
  sections: any[]; // Array of FormSection objects

  @Column({
    type: "enum",
    enum: FormStatus,
    default: FormStatus.DRAFT
  })
  status: FormStatus;

  @Column({ nullable: true })
  projectId: string;

  @ManyToOne(() => Project, { onDelete: "SET NULL" })
  @JoinColumn({ name: "projectId" })
  project: Project;

  @OneToMany(() => FormRecord, (record) => record.form)
  records: FormRecord[];

  @Column({ type: "json", nullable: true })
  metadata: Record<string, any>;

  @Column({ unique: true, nullable: true })
  shareSlug: string;

  @Column({ type: "json", nullable: true })
  shareConfig: {
    successTitle?: string;
    successDescription?: string;
    isPublic?: boolean;
    internalPermissions?: Array<{
      id: string;
      type: "USER" | "PROJECT" | "DIVISION" | "PROFILE";
      name: string;
      rights: "GUEST" | "EDITOR" | "ADMIN";
      isConfidential: boolean;
      allowMobile: boolean;
    }>;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
