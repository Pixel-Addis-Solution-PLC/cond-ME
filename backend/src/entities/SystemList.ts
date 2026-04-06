import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn
} from "typeorm";
import { SystemListItem } from "./SystemListItem";

@Entity("system_lists")
export class SystemList {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ default: false })
  isDisaggregation: boolean;

  @Column({ default: false })
  hasIcon: boolean;

  @Column({ default: true })
  hasColor: boolean;

  @Column({ default: false })
  hasNumericValue: boolean;

  @Column({ default: false })
  hasAbbreviation: boolean;

  @OneToMany(() => SystemListItem, (item) => item.systemList, { cascade: true })
  items: SystemListItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
