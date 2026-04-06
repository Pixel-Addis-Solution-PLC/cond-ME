import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn, 
  ManyToOne, 
  JoinColumn 
} from "typeorm";
import { Indicator } from "./Indicator";

@Entity("indicator_results")
export class IndicatorResult {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  indicatorId: string;

  @ManyToOne(() => Indicator, (indicator) => indicator.results, { onDelete: "CASCADE" })
  @JoinColumn({ name: "indicatorId" })
  indicator: Indicator;

  @Column({ type: "date" })
  periodStartDate: Date;

  @Column({ type: "date" })
  periodEndDate: Date;

  @Column({ type: "decimal", precision: 15, scale: 2 })
  actualValue: number;

  @Column({ type: "text", nullable: true })
  comment: string;

  @Column({ type: "simple-json", nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
