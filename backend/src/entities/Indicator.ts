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
import { LogframeNode } from "./LogframeNode";
import { IndicatorResult } from "./IndicatorResult";

export enum IndicatorDataType {
  NUMBER = "NUMBER",
  PERCENTAGE = "PERCENTAGE",
  BOOLEAN = "BOOLEAN",
  CURRENCY = "CURRENCY"
}

export enum IndicatorDirection {
  INCREASING = "INCREASING",
  DECREASING = "DECREASING"
}

@Entity("indicators")
export class Indicator {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  nodeId: string;

  @ManyToOne(() => LogframeNode, (node) => node.indicators, { onDelete: "CASCADE" })
  @JoinColumn({ name: "nodeId", foreignKeyConstraintName: "FK_INDICATOR_NODE" })
  node: LogframeNode;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({
    type: "enum",
    enum: IndicatorDataType,
    default: IndicatorDataType.NUMBER
  })
  dataType: IndicatorDataType;

  @Column({
    type: "enum",
    enum: IndicatorDirection,
    default: IndicatorDirection.INCREASING
  })
  direction: IndicatorDirection;

  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true })
  baselineValue: number;

  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true })
  targetValue: number;

  @Column({ type: "varchar", length: 100, nullable: true })
  unit: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  frequency: string;

  @OneToMany(() => IndicatorResult, (result: any) => result.indicator)
  results: IndicatorResult[];

  @Column({ type: "simple-json", nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
