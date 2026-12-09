// このファイルは `pnpm run types:generate` が生成します。手で編集しないでください。
// 生成元: sp-kintai-api の prisma/schema.prisma（単一の真実源）
//
// 配布方針（chatgpt-gas#453 / sp-kintai-api#210）:
//  - Prisma のランタイム型に依存しない self-contained な型定義です。consumer 側に
//    `@prisma/client` を入れる必要はありません。
//  - **スカラーのみ**を含みます。リレーション（User.kintais 等）は API レスポンスに
//    含まれないため、型にも出していません。
//  - **DateTime は `string`** です。JSON 越しに届くのは ISO 8601 文字列です。
//  - enum は型ユニオンです。本パッケージは JS を含まないため、実行時に値として
//    参照できる const は提供しません（`as HolidayType` のような型注釈で使ってください）。

/** 勤怠の変更履歴の操作種別 */
export type KintaiHistoryOp =
  | 'UPDATE'
  | 'DELETE';

/**
 * 休暇区分
 * 主に就業規則 第 15・17〜24・43 条の休暇・休業を 1 日単位（有給・看護・介護は半日も）で持つ。
 * 時間単位の Ikujijikan / Bosei / Seiri は未対応（データモデル拡張とセットで検討）。
 * Ikukyu は育児休業、Kyushoku は私傷病休職を表す。
 */
export type HolidayType =
  /** 有給（１日） */
  | 'YukyuDay'
  /** 有給（半日） */
  | 'YukyuHalf'
  /** 振休 */
  | 'Furikyu'
  /** 代休 */
  | 'Daikyu'
  /** 欠勤 */
  | 'Kekkin'
  /** 休職 (私傷病休職、第 24 条) */
  | 'Kyushoku'
  /** 慶弔休暇 (第 22 条) */
  | 'Keicho'
  /** 育児休業 (第 21 条 / 育介法) */
  | 'Ikukyu'
  /** 公休日（週5日勤務以外の人が設定する休み） */
  | 'Kokyu'
  /** 産前休業 (第 18 条 1 項) */
  | 'Sanzen'
  /** 産後休業 (第 18 条 2 項) */
  | 'Sango'
  /** 子の看護等休暇 (第 21 条 / 育介法) */
  | 'KoNoKango'
  /** 介護休暇 (第 21 条 / 育介法) */
  | 'Kaigo'
  /** 介護休業 (第 21 条 / 育介法) */
  | 'KaigoLong'
  /** 裁判員等休暇 (第 23 条) */
  | 'Saibanin'
  /** 業務上災害療養 (第 43 条 / 労災) */
  | 'Ryouyou'
  /**
   * 半日区分（#251）。有給（YukyuDay / YukyuHalf）と同じく「1 日 / 半日」を enum の値で分ける。
   * 半日 = 3 時間 45 分（第 17 条 4 項）= 0.5 日。時間単位の取得は #138 で別途検討する
   * 子の看護等休暇（半日）
   */
  | 'KoNoKangoHalf'
  /** 介護休暇（半日） */
  | 'KaigoHalf';

/** システムが送るメールの種類（#369） */
export type MailSendKind =
  /** 毎月 15 日の勤怠入力のリマインド（全社宛て） */
  | 'KintaiInputReminder';

export type MailSendStatus =
  /** 送信の前に作る。送信の途中で落ちるとこのまま残る（送ったか分からないので自動で再送しない） */
  | 'SENDING'
  | 'SENT'
  /** SES が拒否した・届かなかった。次の起動で再送する */
  | 'FAILED';

/** 社員マスタ */
export interface User {
  email: string;
  name: string;
  /** Postgresqlの連番は1から開始になる */
  userNo: number;
  /** 入社日：yyyy-mm-dd 形式とする。 */
  enter_date: string;
  /** 退職日：yyyy-mm-dd 形式とする。退職していない場合は null */
  quit_date: string | null;
  /** 週に働く日数 */
  work_day_per_week: number;
  /** 管理者（上長がいない場合のデフォルトの上長） */
  is_admin: boolean;
  /**
   * 勤怠記録の対象者かどうか。false の場合は勤怠データを生成せず、月次サマリー等の集計対象からも除外する。
   * 代表取締役・取締役等の労基法 41 条 2 号該当者を想定（就業規則第 16 条の 2）。
   * システム管理機能 (`is_admin`) とは独立した概念で、両者を併用することで「勤怠は記録しないが管理機能は利用できる」運用が可能。
   */
  is_kintai_target: boolean;
  /**
   * 管理監督者かどうか（労基法 41 条 2 号 / 就業規則第 16 条の 2。取締役・執行役員・部長職等）。
   * true の場合、時間外・休日割増の適用除外対象。is_admin（システム権限）・is_kintai_target（集計対象）とは
   * いずれも別概念（例: 部長職は is_kintai_target=true で勤怠は記録するが管理監督者=true で割増除外）。
   * ※ 本フラグは「事実の保持」のみ。深夜割増（労基法 37 条）の扱い（41 条は深夜業を除外しない）を含む
   * 割増計算ロジックは下流（#80）で社労士確認のうえ実装する。現状は消費側なし。
   */
  is_manager_supervisor: boolean;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/** 「1人のUserが複数の上司を持つ」という多対多（Many-to-Many）の関係 */
export interface UserManager {
  userEmail: string;
  managerEmail: string;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/** 祝日マスタ */
export interface Holidays {
  /** 祝日：yyyy-mm-dd 形式とする。 */
  date: string;
  /** 曜日(日月火水木金土のいずれか) */
  day_of_week: string;
  /** 祝日名 */
  name: string | null;
  /** メモ */
  memo: string | null;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/**
 * 会計期マスタ
 * 期 1〜11（12 月始まり）は yyyy-11-16 〜 yyyy+1-11-15 / grantDate=yyyy-12-01。
 * 変則 期 12 は 2025-11-16 〜 2026-03-15 / grantDate=2025-12-01 (4 ヶ月)。
 * 期 13〜（4 月始まり）は yyyy-03-16 〜 yyyy+1-03-15 / grantDate=yyyy-04-01。
 * 期境界・付与日は本テーブルを参照する（date.ts にハードコードしない）。
 * `findFiscalPeriodByDate(date)` で日付から ki を引く運用のため、startDate / endDate は
 * 全期で重複なし・隙間なしに seed する必要がある。
 */
export interface FiscalPeriod {
  /** 期番号 (1 始まり) */
  ki: number;
  /** 期の開始日 yyyy-mm-dd 形式 (kintai cycle 境界 = 16 日始まり) */
  startDate: string;
  /** 期の終了日 yyyy-mm-dd 形式 (kintai cycle 境界 = 15 日終わり) */
  endDate: string;
  /** 有給付与日 yyyy-mm-dd 形式 (就業規則ベース) */
  grantDate: string;
  /** 期の最初の勤怠月 (1-12)。台帳の月別消化の月インデックス (getMonthIdxInKi) に使う */
  fiscalStartMonth: number;
  /** 期の長さ (月数)。通常 12、変則 12 期のみ 4 */
  monthCount: number;
  /** 変則期フラグ。UI で「変則」表示するため */
  isShortPeriod: boolean;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
}

/** 勤怠データ */
export interface Kintai {
  email: string;
  date: string;
  /** 休暇区分 */
  type: HolidayType | null;
  /** 休日かどうか（土日・年末年始・祝日マスタの日。作成時に決まる） */
  is_holiday: boolean;
  /**
   * 有給に使った時間数：hh:mm 形式とする。
   * 有給１日の場合は07:30, 有給半日の場合は3:45とする（就業規則 17 条 4 項）。
   */
  paid_hours: string;
  /** 勤務開始時間：hh:mm 形式とする。 */
  start: string;
  /** 勤務終了時間：hh:mm 形式とする。 */
  end: string;
  /** 休憩時間：hh:mm 形式とする。 */
  break: string;
  /** 労働時間：hh:mm 形式とする。 */
  work_hours: string;
  /** うち深夜労働時間：hh:mm 形式とする。 */
  late_night_work_hours: string;
  /**
   * 管理用: defaultはデータ移行用
   * 会社の期数
   */
  ki: number;
  /** このデータが属する勤怠月。yyyy-m 形式（月はゼロ埋めしない） */
  yyyymm: string;
  /** メモ欄。特に振休の場合は対象となる日付を入れる。 */
  memo: string | null;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/**
 * 勤怠の変更履歴（#53）。追記のみで、更新・削除はしない。
 * 内容が変わった UPDATE と、社員の削除に伴う DELETE を 1 行ずつ残す。月次の自動作成（空行の CREATE）は残さない。
 * User / Kintai への外部キーは張らない（社員を削除しても履歴を残すため）。
 */
export interface KintaiHistory {
  id: number;
  /** 変更した勤怠の主キー */
  email: string;
  date: string;
  operation: KintaiHistoryOp;
  /** 変更前 / 変更後の勤怠（主キーと監査カラムを除く全列）。DELETE の after は null */
  before: unknown;
  after: unknown | null;
  /**
   * 管理者が編集ロックを越えて保存した場合の理由（'deadline' 期限切れ / 'future' 今月度より後 / 'retired' 退職者）。
   * 通常の編集は null
   */
  lock_reason: string | null;
  /** 操作者のメールアドレス（getOperator の戻り値） */
  changed_by: string;
  /** 変更日時 */
  changed_at: string;
}

/** 年間有給管理テーブル */
export interface AnnualYukyu {
  /** 社員のemail */
  email: string;
  /** 期数 */
  ki: number;
  /** 基準日 yyyy-mm-dd形式 */
  standardDate: string;
  /** この期の開始日 yyyy-mm-dd形式 */
  start: string;
  /** この期の終了日 yyyy-mm-dd形式 */
  end: string;
  /** 有給付与（調整前） */
  grantedOrigin: number;
  /** 有給付与（調整後） */
  granted: number;
  /**
   * 付与日数を確定した日時（#398）。null は未確定（確定する日 = 付与日と入社日の遅いほう、の前に作られた行。仮の値）。
   * 確定する日以後の最初の計算で確定し、その後は勤怠の保存・月次の作成では変えない
   * （付与の後に週の所定労働日数などが変わっても、その期の付与日数は変わらない）。
   * 確定した値が変わるのは、recompute（`POST /v1/yukyu/annual/recompute`）の対象になったときと、
   * その行に override を入れたときだけ。
   */
  grantFixedAt: string | null;
  /**
   * 台帳開始時点（最小 ki>=11 行）の開繰越シード = ki<=10 から期11 へ繰り越された確定残（日）。
   * KINTAI_SYSTEM_STARTED 前の消化は Kintai に存在せず再計算不能なため、Excel 移行値由来の確定値を保持する（#124）。
   * 台帳 (YukyuLedgerService) は最小 ki 行の値だけを開繰越ロットに使う（他の行の値は読まない）。
   */
  openingCarryoverDays: number | null;
  /**
   * 有給付与日数の手動 override。
   * null なら getGrantedYukyu の自動計算値 (granted) を使用。設定されている場合は granted/grantedOrigin を
   * 上書きし、recomputeAnnualYukyu 経由でも保護される。
   * 想定用途: 決算期変更時の特例措置（12 期=変則 4 ヶ月、13 期=新基準初年度）や、就業規則の比例調整に
   * 収まらない個別合意（wpw<5 の社員で標準ロジックと異なる付与等）。
   */
  grantedOverride: number | null;
  /** override の根拠 (監査用)。例: "決算期変更 12 期特例措置 (2026-05 社労士確認)" */
  grantedOverrideReason: string | null;
  /** override を設定したオペレータのメール */
  grantedOverrideBy: string | null;
  /** override を設定した日時 */
  grantedOverrideAt: string | null;
  /**
   * 有給使用日数の手動調整。
   * null なら Kintai の消化をそのまま使う。設定されている場合は台帳 (YukyuLedgerService) が残高計算で、
   * その期の消化合計（Kintai から求める / #162）から本値を差し引いた日数を上限に引き当てる。
   * 想定用途: 過去 Kintai データが本人の登録ミス等で過剰計上されており、HR 側で人事的に
   * 相殺調整した日数を「使用扱いしない」と確定したケース (例: 11 期の消化 16 日を相殺)。
   */
  totalUsedAdjustment: number | null;
  /** adjustment の根拠 (監査用)。例: "HR 確定: 本人の勤怠登録ミス分 16 日を相殺 (2026-05)" */
  totalUsedAdjustmentReason: string | null;
  /** adjustment を設定したオペレータのメール */
  totalUsedAdjustmentBy: string | null;
  /** adjustment を設定した日時 */
  totalUsedAdjustmentAt: string | null;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/**
 * 社員の勤務条件（所定労働曜日・1 日の所定労働時間）の履歴（#380）。
 * 短日数勤務者（週 5 日未満）と、1 日の所定労働時間が 7:30 でない社員だけが行を持つ。
 * 月度（清算期間）の集計と勤怠の作成は、月度の初日（入社した月度は入社日）に有効な行を使う。
 */
export interface UserWorkCondition {
  id: number;
  email: string;
  /** 適用開始日：yyyy-mm-dd 形式。月度の初日（16 日）か、本人の入社日 */
  effective_from: string;
  /** 所定労働曜日。1（月）〜 5（金）の昇順（JS の Date#getDay と同じ番号） */
  scheduled_work_dow: number[];
  /** 1 日の所定労働時間（分） */
  daily_scheduled_minutes: number;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/**
 * 子の看護等休暇の対象判定に使う子の情報（#252）。氏名は持たない（目的は年齢判定のみ）。
 * 家族情報は機微情報なので User には列を足さず別テーブルに置く。登録・変更・削除は管理者のみ。
 */
export interface UserChild {
  id: number;
  email: string;
  /** 生年月日：yyyy-mm-dd 形式 */
  birthDate: string;
  /** 「第1子」など識別用の任意ラベル */
  memo: string | null;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/** 介護休暇の対象家族の人数（現在値のみ。履歴は持たない / #252） */
export interface UserCareFamily {
  email: string;
  targetFamilyCount: number;
  /** 作成日 */
  created_at: string;
  /** 更新日 */
  updated_at: string;
  /** 作成者 */
  created_by: string | null;
  /** 更新者 */
  updated_by: string | null;
}

/**
 * システムが送ったメールの記録（#369）。送る前に行を作り（[kind, key] の一意制約で先取り）、
 * Cloud Scheduler の再試行や二重起動でも 2 通目を送らない。宛先・本文は持たない（個人のメールアドレスを増やさない）
 */
export interface MailSendLog {
  id: number;
  kind: MailSendKind;
  /** kind の中で一意な送信の単位。KintaiInputReminder は勤怠月（yyyy-mm） */
  key: string;
  status: MailSendStatus;
  /** SES が返す MessageId（送信できたときだけ） */
  message_id: string | null;
  created_at: string;
  updated_at: string;
}
