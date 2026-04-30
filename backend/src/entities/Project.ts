import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from "typeorm";
import { LogframeNode } from "./LogframeNode";

@Entity("projects")
export class Project {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @OneToMany(() => LogframeNode, (node) => node.project)
  nodes: LogframeNode[];

  @Column({ type: "varchar", length: 100, unique: true })
  code: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "date" })
  startDate: Date;

  @Column({ type: "date" })
  endDate: Date;

  @Column({ type: "varchar", length: 50, default: "In Design" })
  status: string;

  @Column({ type: "simple-json", nullable: true })
  divisions: string[];

  @Column({ type: "varchar", length: 500, nullable: true })
  photo: string;

  @Column({ type: "simple-json", nullable: true })
  locations: Array<{
    region: string;
    city?: string;
    woreda?: string;
    kebele?: string;
  }>;

  @Column({ type: "simple-json", nullable: true })
  donors: string[];

  @Column({ type: "simple-json", nullable: true })
  sectors: string[];

  @Column({ type: "decimal", precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: "decimal", precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true })
  budget: number;

  @Column({ type: "varchar", length: 255, nullable: true })
  mainContact: string;

  @Column({ type: "simple-json", nullable: true })
  implementingPartners: string[];

  @Column({ type: "simple-json", nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
