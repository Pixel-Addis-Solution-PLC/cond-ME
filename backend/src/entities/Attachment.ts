import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn
} from "typeorm";
import { Project } from "./Project";
import { LogframeNode } from "./LogframeNode";
import { User } from "./User";

export enum AttachmentType {
  FILE = "FILE",
  LINK = "LINK",
  IMAGE = "IMAGE",
}

@Entity("attachments")
export class Attachment {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  originalName: string;

  @Column({ type: "enum", enum: AttachmentType, default: AttachmentType.FILE })
  type: AttachmentType;

  @Column()
  url: string;

  @Column({ nullable: true })
  mimeType: string;

  @Column({ type: "int", nullable: true })
  size: number;

  @Column({ nullable: true })
  projectId: string;

  @ManyToOne(() => Project, { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "projectId" })
  project: Project;

  @Column({ nullable: true })
  nodeId: string;

  @ManyToOne(() => LogframeNode, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "nodeId" })
  node: LogframeNode;

  @Column({ nullable: true })
  uploadedById: string;

  @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "uploadedById" })
  uploadedBy: User;

  @CreateDateColumn()
  createdAt: Date;
}
