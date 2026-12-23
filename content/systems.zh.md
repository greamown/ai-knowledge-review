# 2027 AI Systems Engineer

---

## 5. W01–W04 · Computer Systems & Architecture

章節：0

### 名詞白話
虛擬位址由作業系統與硬體映射到實體記憶體。

本月實作成果：AI System Architecture Diagram (C4)

### 一句話結論
行程有獨立的虛擬位址空間。同一行程的執行緒共享堆積，各有自己的堆疊。

### 逐步推導
**W01 · 01-04–01-10 · Process、Thread、Virtual Memory**
畫出 API 與工作程式各自的位址空間，標出哪些狀態必須透過訊息傳遞。

**W02 · 01-11–01-17 · Concurrency、Mutex、Deadlock**
列出兩個執行緒取得兩把鎖的順序。統一順序可消除這兩把鎖之間的循環等待。

**W03 · 01-18–01-24 · System Design、Scalability**
把工作程式從一個增加到兩個，觀察資料庫等待時間能否解釋吞吐量變化。

**W04 · 01-25–01-31 · Microservices、Event-driven Architecture**
用 C4 畫出 IndustrialClaw 的使用者、服務與事件，標註誰擁有任務狀態。

### 面試官想聽什麼
說清楚哪些資料共享、哪些必須跨行程傳遞。

### 常見錯誤
把服務方塊當成執行緒，忽略部署邊界。

### 追問
**問：** 多開行程會自動共享任務清單嗎？

**答：** 一般記憶體中的清單不會自動同步。可透過佇列分派任務。

### 延伸深挖
**問：** 相同位址會指向相同資料嗎？

**答：** 兩個行程可以把同一虛擬位址映射到不同的實體頁面。

**問：** 鎖能避免所有並行錯誤嗎？

**答：** 兩個執行緒各持一把鎖再等待對方，就可能死結。

### 測驗
同一行程的兩個執行緒通常共享什麼？
- [x] 堆積
- [ ] 呼叫堆疊
- [ ] 程式計數器
- [ ] 暫存器狀態

### 延伸閱讀
- [OSTEP](https://pages.cs.wisc.edu/~remzi/OSTEP/)
- [MIT 6.1810](https://pdos.csail.mit.edu/6.1810/)
- [System Design Primer](https://github.com/donnemartin/system-design-primer)
- [Architecture Patterns with Python](https://www.cosmicpython.com/)
- [C4 Model](https://c4model.com/)

---

## 6. W05–W08 · Distributed Systems & Agent Architecture

章節：0

### 名詞白話
冪等表示重複執行同一操作仍保留相同的預期效果。

本月實作成果：Distributed Agent Architecture Design

### 一句話結論
設計可重試的分散式任務時，用穩定的任務 ID 識別重送，並持久化進度和結果。

### 逐步推導
**W05 · 02-01–02-07 · RPC、gRPC、Distributed System**
畫出 gRPC 請求已執行但回應遺失的時序，標出呼叫端能確定的事。

**W06 · 02-08–02-14 · Replication、Consistency、Raft**
用三個 Raft 節點模擬一個離線。固定成員下仍有兩票可形成多數。

**W07 · 02-15–02-21 · Message Queue、Task Scheduling**
在寫入結果後、確認訊息前中斷工作程式，檢查重送是否造成重複寫入。

**W08 · 02-22–02-28 · Multi-Agent、Harness、Orchestration**
設計 Agent Harness 的排程、租約和復原流程，加入第二個工作程式測試接手。

### 面試官想聽什麼
指出在哪一步當機會重複執行，以及如何復原。

### 常見錯誤
把逾時解讀成遠端沒有執行。

### 追問
**問：** 只記錄任務完成就夠嗎？

**答：** 外部副作用和完成標記之間可能中斷。下游也需要去重或對帳。

### 延伸深挖
**問：** 租約到期能保證舊工作程式停止嗎？

**答：** 舊工作程式可能只是暫停。寫入端可拒絕過期的租約版本。

**問：** 三個節點只剩一個能提交新紀錄嗎？

**答：** 固定三成員的 Raft 群組需要多數，單一節點不足。

### 測驗
RPC 逾時後重送，應保留什麼？
- [ ] 上一個行程的記憶體位址
- [x] 同一次操作的冪等鍵
- [ ] 原連線的檔案描述符
- [ ] 每次都重新產生的任務 ID

### 延伸閱讀
- [MIT 6.5840 Distributed Systems](https://pdos.csail.mit.edu/6.5840/)
- [Designing Data-Intensive Applications](https://dataintensive.net/)
- [Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)

---

## 7. W09–W13 · Engineering Judgment

章節：0

### 名詞白話
技術債是當前取捨帶來的後續修改與維護負擔。

本月實作成果：LLM Runtime Technology Comparison & ADR

### 一句話結論
架構決策紀錄（ADR）應列出限制、替代方案、選擇理由和重評條件。

### 逐步推導
**W09 · 03-01–03-07 · Architecture Trade-offs**
先寫出部署硬體、同時請求量與延遲門檻，再篩選推論引擎。

**W10 · 03-08–03-14 · Technology Selection、Build vs. Buy**
比較自建與採用現成引擎各自需要維護的介面。

**W11 · 03-15–03-21 · Technical Debt、TCO**
把升級工時、停機和遷移成本納入總持有成本（TCO）。

**W12 · 03-22–03-28 · ADR、Architecture Review**
用同一工作負載比較 vLLM、Ollama、LM Studio、SGLang、llama.cpp，未支援項目另列。

**W13 · 03-29–04-04 · 季度複習與補進度**
複查 ADR，寫出哪項量測改變時會重新選型。

### 面試官想聽什麼
列出被淘汰的方案及其不符合的必要條件。

### 常見錯誤
忽略維護工時，只看授權費用。

### 追問
**問：** 兩個方案效能接近怎麼選？

**答：** 依團隊部署能力比較維護、回滾與遷移成本。

### 延伸深挖
**問：** 為何保留未採用的方案？

**答：** 硬體預算或流量改變時，可以直接重查當初的限制。

**問：** 如何比較未支援的硬體？

**答：** 列為不適用並說明限制，填零會混淆缺少支援和低效能。

### 測驗
哪項最能支持選型決策？
- [ ] 單次最快值
- [ ] 功能總數
- [x] 目標硬體上的同條件測試
- [ ] 專案星數

### 延伸閱讀
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
- [Architecture Decision Records](https://adr.github.io/)
- [Martin Fowler](https://martinfowler.com/)
- [Software Engineering at Google](https://abseil.io/resources/swe-book)
- [Technology Radar](https://www.thoughtworks.com/radar)

---

## 8. W14–W17 · GPU Programming

章節：1

### 名詞白話
SIMT 讓一組執行緒共同執行指令，各自處理資料。

本月實作成果：CUDA / HIP Benchmark

### 一句話結論
GPU 向量加法要先驗證索引與邊界，再分開量測核心執行和資料傳輸。

### 逐步推導
**W14 · 04-05–04-11 · GPU Architecture、SIMT**
用同一組執行緒走不同分支的例子說明 SIMT 分歧。

**W15 · 04-12–04-18 · CUDA、Thread、Block、Grid**
以區塊編號乘區塊大小再加執行緒編號算一維索引，先檢查索引小於 N。

**W16 · 04-19–04-25 · GPU Memory Hierarchy**
比較連續和跨距讀取，記錄有效頻寬及存取模式。

**W17 · 04-26–05-02 · HIP、ROCm、CUDA Portability**
有相容裝置才跑 CUDA 和 HIP 對照。記錄硬體、編譯選項和同步方式。

### 面試官想聽什麼
交代有效資料量、計時範圍與數值誤差。

### 常見錯誤
測試長度剛好整除區塊大小，漏掉尾端錯誤。

### 追問
**問：** 如何檢查最後一個區塊？

**答：** 選區塊大小加一的輸入，逐項對照 CPU 結果。

### 延伸深挖
**問：** 向量相加每個元素搬多少資料？

**答：** 兩次 FP32 讀取和一次寫入合計 12 bytes 的有效資料。

**問：** 如何計算有效頻寬？

**答：** 將有效資料量 12N bytes 除以核心執行秒數，再換算為 GB/s。

### 測驗
非同步啟動後立刻讀主機時鐘，最容易漏算什麼？
- [ ] 陣列長度
- [ ] 編譯器版本
- [ ] 執行緒編號
- [x] 尚未完成的 GPU 工作

### 延伸閱讀
- [CUDA Programming Guide](https://docs.nvidia.com/cuda/cuda-c-programming-guide/)
- [CUDA Best Practices](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/)
- [AMD ROCm Documentation](https://rocm.docs.amd.com/)

---

## 9. W18–W21 · LLM Inference Internals

章節：1

### 名詞白話
注意力用查詢找出相關位置，KV 快取讓後續步驟重用先前資訊。

本月實作成果：LLM Memory Analysis Report

### 一句話結論
推論記憶體包含權重、KV 快取和暫存區，應分別估算再對照峰值。

### 逐步推導
**W18 · 05-03–05-09 · Transformer、Attention**
追蹤一個查詢如何與先前的鍵計算權重，再加權彙整值。

**W19 · 05-10–05-16 · Prefill、Decode、KV Cache**
分開記錄提示詞處理和逐步生成期間的快取增長。

**W20 · 05-17–05-23 · PagedAttention、FlashAttention**
比較 PagedAttention 如何分配快取頁，以及 FlashAttention 如何分塊減少記憶體搬移。

**W21 · 05-24–05-30 · Quantization、Precision**
在可用的 A6000 或 Orin NX 上逐次改變上下文、批次或精度，記錄預估與實測差距。

### 面試官想聽什麼
區分快取容量、實際配置量與記憶體流量。

### 常見錯誤
假設權重量化也會自動降低快取精度。

### 追問
**問：** 為什麼實測可能呈階梯狀？

**答：** 配置器可能一次配置一整頁，未填滿前用量不再增加。

### 延伸深挖
**問：** 為何增加批次可能耗盡記憶體？

**答：** 權重可共用，但各序列通常需要各自的快取空間。

**問：** 精度降低後還要測什麼？

**答：** 用相同案例比較輸出品質與延遲，確認目標裝置的核心能受益。

### 測驗
固定精度且無共享時，什麼直接增加完整 KV 快取用量？
- [x] 增加快取中的 token 數
- [ ] 縮短日誌保留時間
- [ ] 更改服務名稱
- [ ] 降低監控頻率

### 延伸閱讀
- [PagedAttention paper](https://arxiv.org/abs/2309.06180)
- [FlashAttention](https://github.com/Dao-AILab/flash-attention)
- [vLLM Documentation](https://docs.vllm.ai/)

---

## 10. W22–W26 · Inference Optimization

章節：1

### 名詞白話
尾端延遲反映最慢一部分請求的等待時間。

本月實作成果：LLM Inference Benchmark Report

### 一句話結論
固定負載後同時量測首字時間、生成間隔、吞吐量和尾端延遲，才能判讀排程取捨。

### 逐步推導
**W22 · 05-31–06-06 · Continuous Batching、Scheduling**
比較固定與連續批次下短請求的等待時間。

**W23 · 06-07–06-13 · Tensor / Pipeline Parallelism**
畫出張量平行的層內通訊與管線平行的階段交接。

**W24 · 06-14–06-20 · Triton、GPU Kernel Optimization**
用 Triton 改一個分塊尺寸，先核對數值再比較執行時間。

**W25 · 06-21–06-27 · Nsight、GuideLLM、Profiling**
用 GuideLLM 記錄負載和延遲，用 Nsight 對照 GPU 時間軸。

**W26 · 06-28–07-04 · 季度複習與效能實驗**
彙整 P95、P99、VRAM 和可取得的能耗。用 Roofline 比對算力與頻寬上限。

### 面試官想聽什麼
說出改善吞吐量付出的延遲代價。

### 常見錯誤
同時改模型和排程，無法歸因。

### 追問
**問：** 怎麼定位首字時間變慢？

**答：** 分開量排隊與 prefill，對照同長度輸入的時間軸。

### 延伸深挖
**問：** 為何更大批次可能讓首字變慢？

**答：** 若排程器等候湊批，低流量下等待時間可能超過運算節省。

**問：** 如何初步判讀 Roofline？

**答：** 取峰值算力與頻寬乘運算強度兩者的較小值，再與實測對照。

### 測驗
吞吐量升高，怎麼確認慢請求沒惡化？
- [ ] 只看模型參數量
- [x] 對照同負載的 P99 延遲
- [ ] 只看平均 GPU 使用率
- [ ] 只看批次大小

### 延伸閱讀
- [Triton Tutorials](https://triton-lang.org/main/getting-started/tutorials/index.html)
- [NVIDIA Nsight Systems](https://developer.nvidia.com/nsight-systems)
- [GuideLLM](https://github.com/vllm-project/guidellm)
- [AMD ROCm Inference](https://rocm.docs.amd.com/)
- [vLLM Optimization](https://docs.vllm.ai/en/latest/configuration/optimization/)

---

## 11. W27–W30 · Software Verification

章節：2

### 名詞白話
性質測試檢查許多輸入都必須滿足的規則。

本月實作成果：Automated Testing Framework

### 一句話結論
回歸測試先重現錯誤，再用同一案例證明修正有效，最後加入持續整合。

### 逐步推導
**W27 · 07-05–07-11 · Unit Test、Integration Test**
單元測試檢查任務狀態轉移，整合測試檢查重啟後能否讀回。

**W28 · 07-12–07-18 · Property-based Testing**
產生不同重試序列，檢查已完成任務不會退回執行中。

**W29 · 07-19–07-25 · Contract Test、Testcontainers**
用 Testcontainers 啟動隔離依賴，驗證 API 欄位和錯誤格式。

**W30 · 07-26–08-01 · AI Code Review、Regression Testing**
審查 AI 產生的改動，為逾時、重試與錯誤參數加入發版檢查。

### 面試官想聽什麼
指出測試涵蓋的邊界和可能漏掉的真實依賴。

### 常見錯誤
只檢查回傳成功，沒有檢查持久化結果。

### 追問
**問：** 測試偶爾失敗怎麼處理？

**答：** 保存亂數種子、時序和依賴版本，再縮小重現條件。

### 延伸深挖
**問：** 何時需要整合測試？

**答：** 交易回滾和資料庫約束依賴真實儲存行為，僅用模擬物件可能漏掉錯誤。

**問：** 如何縮小失敗案例？

**答：** 逐步刪除多餘的操作，直到剩下仍會觸發錯誤的最短可重現流程。

### 測驗
哪項最能證明測試會抓到原始缺陷？
- [ ] 只執行新版本
- [ ] 刪除失敗斷言
- [x] 修正前失敗、修正後通過
- [ ] 測試名稱很長

### 延伸閱讀
- [pytest](https://docs.pytest.org/)
- [Hypothesis](https://hypothesis.readthedocs.io/)
- [Testcontainers](https://testcontainers.com/)
- [Google Testing Blog](https://testing.googleblog.com/)

---

## 12. W31–W34 · Agent Evaluation

章節：2

### 名詞白話
終態是任務結束後可觀察的結果，例如訂單是否真的建立。

本月實作成果：Agent Evaluation Framework

### 一句話結論
Agent 評估要分開計算任務成功率、工具選擇和參數正確率，才能定位失敗。

### 逐步推導
**W31 · 08-02–08-08 · LLM Evaluation Methodology**
建立固定案例，明確定義預期終態與可接受替代路徑。

**W32 · 08-09–08-15 · OpenAI Evals、Inspect AI**
把同一組案例映射到 OpenAI Evals 或 Inspect AI，記錄版本。

**W33 · 08-16–08-22 · Tool Calling、Task Success Rate**
檢查工具、參數、最終狀態及失敗後復原，逐項保留證據。

**W34 · 08-23–08-29 · LLM-as-a-Judge、Promptfoo**
用 Promptfoo 比較版本，人工抽查模型評審分歧，並列成本、時間與退步案例。

### 面試官想聽什麼
定義分母、成功條件和人工抽查方法。

### 常見錯誤
把流暢的文字回覆當成任務完成證據。

### 追問
**問：** 如何檢查模型評審偏差？

**答：** 盲化版本並交換答案順序，與人工評分比對。

### 延伸深挖
**問：** 兩條不同的工具路徑都能成功嗎？

**答：** 若都滿足授權、成本限制與終態條件，就可接受多條路徑。

**問：** 如何比較兩個版本的退步？

**答：** 逐案列出舊版成功而新版失敗的案例，避免新進步抵銷舊退步。

### 測驗
工具正確但修改了錯誤記錄，如何評分？
- [ ] 全部成功
- [ ] 只計算 token
- [ ] 排除這筆案例
- [x] 選擇正確，參數與任務失敗

### 延伸閱讀
- [OpenAI Evals](https://github.com/openai/evals)
- [Inspect AI](https://inspect.aisi.org.uk/)
- [Promptfoo](https://github.com/promptfoo/promptfoo)
- [SWE-bench](https://www.swebench.com/)

---

## 13. W35–W39 · System Reliability

章節：2

### 名詞白話
錯誤預算是在指定時間窗內可容許的不合格事件數或比例。

本月實作成果：AI System Observability Dashboard

### 一句話結論
服務等級指標（SLI）衡量實際表現，目標（SLO）決定時間窗內可容許多少不合格事件。

### 逐步推導
**W35 · 08-30–09-05 · SLI、SLO、Error Budget**
若一萬次有效請求要求 99.9% 達標，錯誤預算是十次。

**W36 · 09-06–09-12 · Retry、Circuit Breaker**
針對暫時性失敗設定重試上限和退避，持續失敗時用斷路器暫停呼叫。

**W37 · 09-13–09-19 · OpenTelemetry、Distributed Tracing**
用 OpenTelemetry 串連 Agent、Task、MCP 和模型服務的追蹤。

**W38 · 09-20–09-26 · Prometheus、Grafana**
以 Prometheus 收集請求計數，在 Grafana 顯示錯誤預算消耗。

**W39 · 09-27–10-03 · 季度複習與補進度**
回放一次逾時，交叉檢查日誌、指標和追蹤是否指向相同依賴。

### 面試官想聽什麼
將告警連到使用者影響與可執行的復原措施。

### 常見錯誤
用重試次數取代使用者請求數當分母。

### 追問
**問：** 何時停止重試？

**答：** 遇到永久錯誤或剩餘期限不足以完成下一次呼叫時停止。

### 延伸深挖
**問：** 為什麼重試會放大負載？

**答：** 三層各嘗試三次，最底層最多收到 27 次呼叫。

**問：** 為何不用請求 ID 當指標標籤？

**答：** 每筆請求都產生新序列，改用追蹤系統查單一請求。

### 測驗
預算十次，已發生七次不合格，還剩多少？
- [x] 三次
- [ ] 七次
- [ ] 十次
- [ ] 十七次

### 延伸閱讀
- [Google SRE Books](https://sre.google/books/)
- [OpenTelemetry](https://opentelemetry.io/docs/)
- [Prometheus](https://prometheus.io/docs/)
- [Grafana](https://grafana.com/docs/)

---

## 14. W40–W43 · AI Security

章節：3

### 名詞白話
最小權限只提供任務需要的操作和資源範圍。

本月實作成果：Agent Security & Reliability Report

### 一句話結論
模型提出的工具呼叫應由執行端依使用者身分、資源和操作重新授權。

### 逐步推導
**W40 · 10-04–10-10 · OWASP GenAI Security**
參考 OWASP GenAI 風險，列出外部文字進入 Agent 的位置與能觸及的資料。

**W41 · 10-11–10-17 · Prompt Injection、Tool Permissions**
用合成文件測試越權要求會被拒絕，確認沒有寫入副作用。

**W42 · 10-18–10-24 · Container Isolation、Sandboxing**
在沙箱驗證檔案、網路和記憶體限制，測試資料使用假憑證。

**W43 · 10-25–10-31 · Chaos Engineering、Failure Recovery**
在隔離環境模擬程序停止、逾時、記憶體不足和依賴中斷，記錄復原時間。

### 面試官想聽什麼
區分模型意圖、執行權限和隔離邊界。

### 常見錯誤
只依靠提示詞約束高權限工具。

### 追問
**問：** 如何證明拒絕真的生效？

**答：** 核對拒絕紀錄並比對測試資源前後狀態。

### 延伸深挖
**問：** 唯讀任務需要寫入權限嗎？

**答：** 只授予必要的讀取範圍，寫入請求應由工具端拒絕。

**問：** 如何判斷隔離是否成功？

**答：** 確認受測工作停止時其他工作仍能完成，且資源可回收。

### 測驗
哪一層應在寫入前做最終權限檢查？
- [ ] 模型自評分數
- [x] 工具執行端
- [ ] 輸出文字樣式
- [ ] 前端按鈕顏色

### 延伸閱讀
- [OWASP GenAI Security Project](https://genai.owasp.org/)
- [Docker Security](https://docs.docker.com/engine/security/)
- [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework)
- [Principles of Chaos Engineering](https://principlesofchaos.org/)

---

## 15. W44–W47 · Product Ownership

章節：3

### 名詞白話
驗收條件把需求寫成可重複檢查的情境、操作和結果。

本月實作成果：AI Product PRD & Release Plan

### 一句話結論
產品需求文件（PRD）要把使用者痛點轉成可測量的驗收條件和發布決策。

### 逐步推導
**W44 · 11-01–11-07 · Problem Definition、Customer Needs**
找出 IndustrialClaw 使用者在哪一步需要人工介入，量測目前耗時。

**W45 · 11-08–11-14 · PRD、MVP、Acceptance Criteria**
選最小可行功能，寫出成功情境、失敗處理和效能門檻。

**W46 · 11-15–11-21 · Technical Roadmap、DORA Metrics**
把依賴排入路線圖，用 DORA 相關指標追蹤交付速度與穩定性。

**W47 · 11-22–11-28 · Ownership、Technical Leadership**
指定發布負責人、停止條件與回滾流程，安排設計審查。

### 面試官想聽什麼
說明為何先交付這項功能，以及何時回滾。

### 常見錯誤
把部署次數當成使用者價值。

### 追問
**問：** 怎麼確認功能值得保留？

**答：** 比較發布前後同類任務的人工介入率與完成時間。

### 延伸深挖
**問：** 如何縮小第一版範圍？

**答：** 挑一種常見任務完整走完流程，延後低頻例外的自動化。

**問：** 速度變快就值得發布嗎？

**答：** 還要檢查失敗率與使用者完成率，避免犧牲正確性。

### 測驗
哪個驗收條件可以重複驗證？
- [ ] 功能很完整
- [ ] 使用者應該滿意
- [x] 固定負載下 P95 小於兩秒
- [ ] 感覺更快

### 延伸閱讀
- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles)
- [Working Backwards](https://workingbackwards.com/)
- [SVPG](https://www.svpg.com/articles/)
- [Shape Up](https://basecamp.com/shapeup)
- [DORA](https://dora.dev/)
- [Scrum Guide](https://scrumguides.org/)

---

## 16. W48–W52 · Capstone & Interview

章節：3

### 名詞白話
基準是比較改動效果時固定的參考版本與工作負載。

本月實作成果：AI Systems Engineering Portfolio

### 一句話結論
作品集中的每個工程結論都要能追溯到實驗條件、基準和可重現證據。

### 逐步推導
**W48 · 11-29–12-05 · System Architecture Integration**
串連 C4、分散式任務設計與 ADR，說明關鍵取捨。

**W49 · 12-06–12-12 · Performance & Reliability Validation**
重跑效能和可靠性案例，整合 Agent 評估、安全報告與 PRD。

**W50 · 12-13–12-19 · English Technical Presentation**
用英文做十分鐘簡報，從問題、方案講到量測和限制。

**W51 · 12-20–12-26 · AMD / Qualcomm Mock Interview**
模擬 AMD 或 Qualcomm 面試，練習回答更換硬體後哪些結論需要重測。

**W52 · 12-27–12-31 · 年度總複習與成果整理**
整理全年成果，分開列出已驗證結果、未解問題和下一步。

### 面試官想聽什麼
能清楚劃分個人貢獻、團隊成果與尚未驗證的推測。

### 常見錯誤
把年度預期目標寫成已達成的成績。

### 追問
**問：** 不同硬體能直接引用同一加速比嗎？

**答：** 先重測，因為頻寬、算力與軟體支援都可能改變瓶頸。

### 延伸深挖
**問：** 簡報只有十分鐘，先講什麼？

**答：** 先交代使用者問題、限制和最重要的一項量測，再展示設計選擇。

**問：** 沒有硬體可以實測怎麼辦？

**答：** 標明理論估算、假設和待測步驟，保留空白的實測欄位。

### 測驗
如何支持延遲改善的主張？
- [ ] 規劃中的目標值
- [ ] 未註明環境的截圖
- [ ] 程式碼行數
- [x] 同條件前後分布與重跑步驟

### 延伸閱讀
- [Staff Engineer](https://staffeng.com/)
- [The Staff Engineer’s Path](https://www.oreilly.com/library/view/the-staff-engineers/9781098118723/)
- [The Manager’s Path](https://www.oreilly.com/library/view/the-managers-path/9781491973882/)

---

## 01. 為何等很久才看到第一個 token？

章節：1

### 名詞白話
TTFT 是送出請求到收到首個 token 的時間。TPOT 衡量首個之後平均每個 token 要等多久。

### 一句話結論
先量首個 token 的等待時間，再把剩餘時間除以輸出 token 數減一，分開診斷排隊與生成速度。

### 逐步推導
1. 送出請求後，800 ms 收到首個 token，2,800 ms 收到第 101 個。
2. 後面有 100 個間隔，平均每個間隔是 2,000 ÷ 100 = 20 ms。
3. 若首個 token 慢，對照伺服器的排隊和提示詞處理（prefill）耗時。

### 面試官想聽什麼
能從時間戳重算指標，再說明下一步要查哪段。

### 常見錯誤
把 800 ms 全算到 GPU 上，忽略網路與排隊。

### 追問
**問：** 只輸出一個 token 呢？

**答：** 沒有後續間隔，TPOT 應標為不適用。

### 延伸深挖
**問：** 怎麼區分排隊和長提示詞？

**答：** 固定輸入長度調整到達率，再固定到達率調整輸入長度，比較各階段耗時。

**問：** 平均 20 ms 就代表流暢嗎？

**答：** 個別長停頓會被平均值掩蓋。再看相鄰 token 間隔的高百分位數。

### 測驗
首個 token 在 800 ms、第 101 個在 2,800 ms，TPOT 是多少？
- [ ] 8 ms
- [x] 20 ms
- [ ] 28 ms
- [ ] 800 ms

---

## 02. 模型放得下，為什麼多幾個請求就記憶體不足？

章節：1

### 名詞白話
KV Cache 儲存各層先前 token 的 Key 和 Value，供後續注意力計算重用。

### 一句話結論
一般全注意力模型的 KV 快取原始位元組數為 2 × 層數 × KV 頭數 × 每頭維度 × 元素位元組數 × 快取 token 總數。

### 逐步推導
1. 假設 32 層、8 個 KV 頭、每頭 128 維、每元素 2 bytes。
2. 每個 token 佔 131,072 bytes，也就是 128 KiB。
3. 四個請求各快取 4,096 個 token，沒有共享時共需 2 GiB。

### 面試官想聽什麼
能把權重、快取、暫存空間分開估算。

### 常見錯誤
在 GQA 模型用 Query 頭數代替 KV 頭數。

### 追問
**問：** 輸出變長會怎樣？

**答：** 若每個請求再快取 1,024 個 token，四個請求合計多佔 512 MiB。

### 延伸深挖
**問：** 為什麼量到的數字不同？

**答：** 配置器可能按整頁保留空間，共享前綴也可能減少實際儲存量。

**問：** 權重量化到 4 bit 呢？

**答：** 要另外確認快取精度。若 KV 仍用 16 bit，上述估算不變。

### 測驗
每個 token 佔 128 KiB，四個請求各快取 4,096 個 token，無共享時共多少？
- [ ] 128 MiB
- [ ] 512 MiB
- [x] 2 GiB
- [ ] 8 GiB

---

## 03. 短請求一定得等整批生成完嗎？

章節：1

### 名詞白話
連續批次（Continuous Batching）允許排程器在生成迭代之間重組批次。

### 一句話結論
連續批次可在迭代邊界補入新請求，前提是有足夠的快取空間和運算預算。

### 逐步推導
1. 假設有兩個名額，A 還要生成 100 個 token，B 只剩 2 個，C 正在等待。
2. 每輪各產生一個 token，兩輪後 B 結束，A 還剩 98 個。
3. 若資源允許，下一輪就能安排 C 處理提示詞。

### 面試官想聽什麼
能分辨開始處理和收到首個 token 的時間。

### 常見錯誤
把有空位當成一定有足夠的 GPU 記憶體。

### 追問
**問：** C 的提示詞很長呢？

**答：** 可將 prefill 分塊，讓 A 的生成穿插執行，並量測 A 的輸出間隔。

### 延伸深挖
**問：** 如何避免長請求一直等？

**答：** 可讓等待越久的請求逐步提高優先權，並按長度分組檢查等待時間。

**問：** 如何驗證排程真的改善？

**答：** 重播相同到達時間與長度的請求，同時比較吞吐量、首字延遲和生成間隔。

### 測驗
B 在第二輪結束，資源充足時 C 最早何時可加入？
- [x] 第三輪開始時
- [ ] 等 A 結束
- [ ] 等所有請求重新提交
- [ ] 第二輪開始前

---

## 04. 如何找出符合延遲目標的服務容量？

章節：1

### 名詞白話
P95 是第 95 百分位數。到達率是每秒送入的請求數，完成率則看每秒完成幾個。

### 一句話結論
逐段提高到達率，在錯誤率與延遲都達標、佇列沒有持續變長的負載中，選出最高已驗證值。

### 逐步推導
1. 假設要求 P95 首字時間不超過 1 秒、錯誤率低於 1%。固定輸入與輸出長度分布。
2. 每秒 8 筆時量到 0.8 秒，每秒 10 筆時量到 1.3 秒。兩組都無錯誤，佇列穩定。
3. 目前驗證到每秒 8 筆達標，下一輪測每秒 9 筆以縮小範圍。

### 面試官想聽什麼
能說出測試條件與尚未驗證的區間。

### 常見錯誤
把最高已測合格值當成絕對上限。

### 追問
**問：** 為何還要看佇列？

**答：** 若每秒進來 10 筆卻只完成 9 筆，且無取消或失敗，一分鐘後未完成量就多 60 筆。

### 延伸深挖
**問：** 逾時要怎麼算？

**答：** 把逾時計入失敗並報告總送出量，避免只看成功樣本。

**問：** 為什麼要重複測試？

**答：** 暖機與短暫尖峰可能影響尾端延遲。固定暖機程序，重複測量穩態區間。

### 測驗
每秒 8 筆達標、10 筆超時，能下什麼結論？
- [ ] 每秒 9 筆一定達標
- [ ] 每秒 8 筆就是硬體上限
- [ ] 應直接上線每秒 10 筆
- [x] 已驗證每秒 8 筆，下一步測 9 筆
