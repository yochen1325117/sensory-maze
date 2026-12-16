import { z } from "zod";
import type { LevelSpec } from "./types";

export const levelSpecSchema = z.object({
  id: z.string().min(1).max(40), title: z.string().min(1).max(60), theme: z.enum(["volcano", "plains", "frozen"]),
  intro: z.string().max(300), objective: z.string().max(100), hint: z.string().max(200),
  width: z.number().int().min(9).max(35), height: z.number().int().min(9).max(35),
  loopRatio: z.number().min(0).max(0.3), seed: z.number().int(), baseTemperature: z.number(), baseHumidity: z.number().min(0).max(100)
}).strict();

export const LEVELS: LevelSpec[] = [
  { id: "volcano-001", title: "熔岩之下", theme: "volcano", intro: "你在火山腹內醒來。山腳另一側是一片森林，洞內也有地下水。", objective: "逃離火山，抵達森林", hint: "外面應該更涼爽，但最低溫也可能只是地下水。交叉比較風與氣味。", width: 17, height: 17, loopRatio: 0.14, seed: 184732, baseTemperature: 42, baseHumidity: 24 },
  { id: "plains-001", title: "風的出口", theme: "plains", intro: "石窟外是一望無際的平原。裂縫會製造強風，真正的出口則帶來穩定草香。", objective: "循著對外氣流抵達平原", hint: "最強的風不一定是出口；穩定氣流與草木氣味更可靠。", width: 19, height: 19, loopRatio: 0.16, seed: 730219, baseTemperature: 26, baseHumidity: 64 },
  { id: "frozen-001", title: "冰層之上", theme: "frozen", intro: "你被困在極寒洞窟，地表的微光在溫暖氣流之後。地熱死路也會欺騙你。", objective: "找到較溫暖的地表出口", hint: "溫暖是主要線索；潮濕融水與風能幫你排除地熱死路。", width: 21, height: 21, loopRatio: 0.18, seed: 912408, baseTemperature: -18, baseHumidity: 42 }
].map((level) => levelSpecSchema.parse(level));
