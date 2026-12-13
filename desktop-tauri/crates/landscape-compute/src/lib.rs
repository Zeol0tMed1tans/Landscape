use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CasFastResult {
    pub ok: bool,
    pub formatted: String,
    pub value: Option<f64>,
    pub unit: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NoteDoc {
    pub id: String,
    pub title: String,
    pub body: String,
    #[serde(default)]
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RankedNote {
    pub id: String,
    pub score: f64,
    pub snippet: String,
}

#[derive(Debug, Clone)]
enum Tok {
    Num(f64),
    Ident(String),
    Op(char),
}

fn tokenize_expr(raw: &str) -> Result<Vec<Tok>, String> {
    let chars: Vec<char> = raw.chars().collect();
    let mut out = Vec::new();
    let mut i = 0usize;
    while i < chars.len() {
        let c = chars[i];
        if c.is_whitespace() {
            i += 1;
            continue;
        }
        if c.is_ascii_digit() || c == '.' {
            let start = i;
            let mut seen_dot = c == '.';
            i += 1;
            while i < chars.len() {
                let nc = chars[i];
                if nc.is_ascii_digit() {
                    i += 1;
                } else if nc == '.' && !seen_dot {
                    seen_dot = true;
                    i += 1;
                } else {
                    break;
                }
            }
            let s: String = chars[start..i].iter().collect();
            let v: f64 = s.parse().map_err(|_| format!("Invalid number '{}'", s))?;
            out.push(Tok::Num(v));
            continue;
        }
        if c.is_ascii_alphabetic() || c == '_' {
            let start = i;
            i += 1;
            while i < chars.len() && (chars[i].is_ascii_alphanumeric() || chars[i] == '_') {
                i += 1;
            }
            let s: String = chars[start..i].iter().collect();
            out.push(Tok::Ident(s));
            continue;
        }
        match c {
            '+' | '-' | '*' | '/' | '^' | '%' | '(' | ')' => {
                out.push(Tok::Op(c));
                i += 1;
            }
            '×' => {
                out.push(Tok::Op('*'));
                i += 1;
            }
            '÷' => {
                out.push(Tok::Op('/'));
                i += 1;
            }
            '−' | '–' => {
                out.push(Tok::Op('-'));
                i += 1;
            }
            _ => return Err(format!("Unexpected token '{}'", c)),
        }
    }
    Ok(out)
}

struct Parser<'a> {
    toks: &'a [Tok],
    pos: usize,
}

impl<'a> Parser<'a> {
    fn peek(&self) -> Option<&Tok> {
        self.toks.get(self.pos)
    }

    fn next(&mut self) -> Option<&Tok> {
        let tok = self.toks.get(self.pos);
        if tok.is_some() {
            self.pos += 1;
        }
        tok
    }

    fn parse_add(&mut self) -> Result<f64, String> {
        let mut val = self.parse_mul()?;
        while let Some(Tok::Op(op)) = self.peek().cloned() {
            if op != '+' && op != '-' {
                break;
            }
            self.next();
            let rhs = self.parse_mul()?;
            val = if op == '+' { val + rhs } else { val - rhs };
        }
        Ok(val)
    }

    fn parse_mul(&mut self) -> Result<f64, String> {
        let mut val = self.parse_unary()?;
        while let Some(Tok::Op(op)) = self.peek().cloned() {
            if op != '*' && op != '/' && op != '%' {
                break;
            }
            self.next();
            let rhs = self.parse_unary()?;
            if op == '*' {
                val *= rhs;
            } else {
                if rhs == 0.0 {
                    return Err("Division by zero".to_string());
                }
                val = if op == '/' { val / rhs } else { val % rhs };
            }
        }
        Ok(val)
    }

    fn parse_unary(&mut self) -> Result<f64, String> {
        if let Some(Tok::Op(op)) = self.peek().cloned() {
            if op == '+' {
                self.next();
                return self.parse_unary();
            }
            if op == '-' {
                self.next();
                return Ok(-self.parse_unary()?);
            }
        }
        self.parse_pow()
    }

    fn parse_pow(&mut self) -> Result<f64, String> {
        let base = self.parse_prim()?;
        if let Some(Tok::Op('^')) = self.peek() {
            self.next();
            let exp = self.parse_unary()?;
            return Ok(base.powf(exp));
        }
        Ok(base)
    }

    fn parse_prim(&mut self) -> Result<f64, String> {
        let tok = self.next().cloned().ok_or_else(|| "Unexpected end of expression".to_string())?;
        match tok {
            Tok::Num(v) => Ok(v),
            Tok::Ident(name) => {
                if name == "pi" {
                    return Ok(std::f64::consts::PI);
                }
                if name == "e" {
                    return Ok(std::f64::consts::E);
                }
                if let Some(Tok::Op('(')) = self.peek() {
                    self.next();
                    let arg = self.parse_add()?;
                    match self.next() {
                        Some(Tok::Op(')')) => {}
                        _ => return Err("Expected closing ')'".to_string()),
                    }
                    let out = match name.as_str() {
                        "sin" => arg.sin(),
                        "cos" => arg.cos(),
                        "tan" => arg.tan(),
                        "ln" => arg.ln(),
                        "log" => arg.log10(),
                        "exp" => arg.exp(),
                        "sqrt" => {
                            if arg < 0.0 {
                                return Err("Square root of negative value".to_string());
                            }
                            arg.sqrt()
                        }
                        "abs" => arg.abs(),
                        _ => return Err(format!("Unknown function '{}'", name)),
                    };
                    return Ok(out);
                }
                Err(format!("Unknown identifier '{}'", name))
            }
            Tok::Op('(') => {
                let inner = self.parse_add()?;
                match self.next() {
                    Some(Tok::Op(')')) => Ok(inner),
                    _ => Err("Expected closing ')'".to_string()),
                }
            }
            Tok::Op(c) => Err(format!("Unexpected operator '{}'", c)),
        }
    }
}

pub fn cas_eval_fast(raw: &str) -> CasFastResult {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return CasFastResult {
            ok: false,
            formatted: String::new(),
            value: None,
            unit: None,
            error: Some("Empty expression".to_string()),
        };
    }
    let toks = match tokenize_expr(trimmed) {
        Ok(t) => t,
        Err(e) => {
            return CasFastResult {
                ok: false,
                formatted: String::new(),
                value: None,
                unit: None,
                error: Some(e),
            }
        }
    };
    let mut parser = Parser { toks: &toks, pos: 0 };
    match parser.parse_add() {
        Ok(v) if parser.pos == toks.len() && v.is_finite() => {
            let cleaned = if v.abs() < 1e-12 { 0.0 } else { v };
            let formatted = if (cleaned - cleaned.round()).abs() < 1e-12 {
                format!("{}", cleaned.round() as i64)
            } else {
                format!("{:.10}", cleaned)
                    .trim_end_matches('0')
                    .trim_end_matches('.')
                    .to_string()
            };
            CasFastResult {
                ok: true,
                formatted,
                value: Some(cleaned),
                unit: None,
                error: None,
            }
        }
        Ok(_) => CasFastResult {
            ok: false,
            formatted: String::new(),
            value: None,
            unit: None,
            error: Some("Malformed expression".to_string()),
        },
        Err(e) => CasFastResult {
            ok: false,
            formatted: String::new(),
            value: None,
            unit: None,
            error: Some(e),
        },
    }
}

pub fn rank_notes_fast(query: &str, docs: &[NoteDoc], limit: usize) -> Vec<RankedNote> {
    let q_norm = query.trim().to_lowercase();
    if q_norm.is_empty() || docs.is_empty() {
        return Vec::new();
    }
    let mut seen_terms = HashSet::new();
    let mut terms = Vec::new();
    for part in q_norm.split(|c: char| c.is_whitespace() || ",.;:!?/\\()[]{}\"'`".contains(c)) {
        if !part.is_empty() && seen_terms.insert(part.to_string()) {
            terms.push(part.to_string());
        }
    }
    if terms.is_empty() {
        return Vec::new();
    }

    let n_docs = docs.len() as f64;
    let mut df: HashMap<&str, usize> = HashMap::new();
    for term in &terms {
        df.insert(term.as_str(), 0);
    }
    for doc in docs {
        let hay = format!(
            "{}\n{}\n{}",
            doc.title.to_lowercase(),
            doc.tags.join(" ").to_lowercase(),
            doc.body.to_lowercase()
        );
        for term in &terms {
            if hay.contains(term.as_str()) {
                if let Some(cnt) = df.get_mut(term.as_str()) {
                    *cnt += 1;
                }
            }
        }
    }

    let mut ranked = Vec::new();
    for doc in docs {
        let title_low = doc.title.to_lowercase();
        let tags_low = doc.tags.join(" ").to_lowercase();
        let body_low = doc.body.to_lowercase();
        let mut score = 0.0f64;

        if title_low.contains(&q_norm) {
            score += 6.0;
        }
        if body_low.contains(&q_norm) {
            score += 3.0;
        }
        for term in &terms {
            let doc_freq = *df.get(term.as_str()).unwrap_or(&0) as f64;
            if doc_freq == 0.0 {
                continue;
            }
            let idf = (1.0 + (n_docs - doc_freq + 0.5) / (doc_freq + 0.5)).ln();
            let mut tf = 0.0f64;
            if title_low.contains(term.as_str()) {
                tf += 2.5;
            }
            if tags_low.contains(term.as_str()) {
                tf += 2.0;
            }
            if body_low.contains(term.as_str()) {
                tf += 1.0;
            }
            if tf > 0.0 {
                score += idf * ((tf * 2.2) / (tf + 1.2));
            }
        }
        if score > 0.0 {
            let snippet = doc
                .body
                .chars()
                .take(120)
                .collect::<String>()
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ");
            ranked.push(RankedNote {
                id: doc.id.clone(),
                score: (score * 10000.0).round() / 10000.0,
                snippet,
            });
        }
    }

    ranked.sort_by(|a, b| {
        b.score
            .partial_cmp(&a.score)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| a.id.cmp(&b.id))
    });
    ranked.truncate(limit.clamp(1, 200));
    ranked
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct FsrsReviewFastResult {
    pub rating: u8,
    pub interval_days: u32,
    pub s: f64,
    pub d: f64,
    pub reps: u32,
    pub lapses: u32,
}

pub fn fsrs_review_fast(
    s_in: f64,
    d_in: f64,
    reps: u32,
    lapses: u32,
    elapsed_days: u32,
    rating: u8,
    target_retention: f64,
) -> FsrsReviewFastResult {
    const FACTOR: f64 = 19.0 / 81.0;
    const DECAY: f64 = -0.5;
    const W: [f64; 17] = [
        0.40255, 1.18385, 3.173, 15.69105,
        7.1949, 0.5345, 1.4604, 0.0046,
        1.54575, 0.1192, 1.01925, 1.9395,
        0.11, 0.29605, 2.2698, 0.2315,
        2.9898,
    ];
    let r_clamped = rating.clamp(1, 4);
    let s_cur = if s_in.is_finite() { s_in.clamp(0.1, 36500.0) } else { 0.4 };
    let d_cur = if d_in.is_finite() { d_in.clamp(1.0, 10.0) } else { 5.0 };
    let ret = if target_retention.is_finite() { target_retention.clamp(0.75, 0.98) } else { 0.90 };

    let next_for = |rt: u8| -> (u32, f64, f64, u32) {
        let mut next_lapses = lapses;
        let d0_easy = (W[4] - (W[5] * 3.0).exp() + 1.0).clamp(1.0, 10.0);
        let (next_d, next_s) = if reps == 0 {
            let nd = (W[4] - (W[5] * (rt as f64 - 1.0)).exp() + 1.0).clamp(1.0, 10.0);
            let ns = W[(rt - 1) as usize].clamp(0.1, 36500.0);
            if rt == 1 {
                next_lapses = next_lapses.saturating_add(1);
            }
            (nd, ns)
        } else {
            let delta_d = -W[6] * (rt as f64 - 3.0);
            let nd_raw = d_cur + delta_d * ((10.0 - d_cur) / 9.0);
            let nd = (W[7] * d0_easy + (1.0 - W[7]) * nd_raw).clamp(1.0, 10.0);
            let r_prob = (1.0 + FACTOR * ((elapsed_days as f64) / s_cur)).powf(DECAY).clamp(0.0, 1.0);
            let ns = if rt == 1 {
                next_lapses = next_lapses.saturating_add(1);
                let forget_s = W[11]
                    * nd.powf(-W[12])
                    * ((s_cur + 1.0).powf(W[13]) - 1.0)
                    * ((W[14] * (1.0 - r_prob)).exp());
                forget_s.min(s_cur * 0.85).clamp(0.1, 36500.0)
            } else {
                let hard_p = if rt == 2 { W[15] } else { 1.0 };
                let easy_b = if rt == 4 { W[16] } else { 1.0 };
                let mult = 1.0
                    + W[8].exp()
                        * (11.0 - nd)
                        * s_cur.powf(-W[9])
                        * ((W[10] * (1.0 - r_prob)).exp() - 1.0)
                        * hard_p
                        * easy_b;
                (s_cur * mult).clamp(0.1, 36500.0)
            };
            (nd, ns)
        };
        let ivl = if rt == 1 {
            0
        } else {
            let raw = (next_s / FACTOR) * (ret.powf(1.0 / DECAY) - 1.0);
            raw.round().clamp(1.0, 3650.0) as u32
        };
        (ivl, (next_s * 10000.0).round() / 10000.0, (next_d * 10000.0).round() / 10000.0, next_lapses)
    };

    let (i1, s1, d1, l1) = next_for(1);
    let (r2, s2, d2, l2) = next_for(2);
    let (r3, s3, d3, l3) = next_for(3);
    let (r4, s4, d4, l4) = next_for(4);
    let i2 = r2.max(1).max(i1);
    let i3 = r3.max(i2);
    let i4 = r4.max(i3);

    let (ivl, s_out, d_out, l_out) = match r_clamped {
        1 => (i1, s1, d1, l1),
        2 => (i2, s2, d2, l2),
        3 => (i3, s3, d3, l3),
        _ => (i4, s4, d4, l4),
    };

    FsrsReviewFastResult {
        rating: r_clamped,
        interval_days: ivl,
        s: s_out,
        d: d_out,
        reps: reps.saturating_add(1),
        lapses: l_out,
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlanTaskFastInput {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub minutes: u32,
    #[serde(default)]
    pub score: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PlanBlockFast {
    pub task_id: String,
    pub title: String,
    pub start_min: u32,
    pub end_min: u32,
    pub minutes: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PlanScheduleFastResult {
    pub blocks: Vec<PlanBlockFast>,
    pub overload_mins: u32,
}

pub fn plan_schedule_fast(
    now_min: u32,
    sleep_cutoff: u32,
    daily_cap: u32,
    busy: &[(u32, u32)],
    tasks: &[PlanTaskFastInput],
) -> PlanScheduleFastResult {
    let mut windows: Vec<(u32, u32)> = if now_min < sleep_cutoff {
        vec![(now_min.min(1440), sleep_cutoff.min(1440))]
    } else {
        Vec::new()
    };
    for &(bs, be) in busy {
        if be <= bs {
            continue;
        }
        let mut next = Vec::new();
        for (fs, fe) in windows {
            if be <= fs || bs >= fe {
                next.push((fs, fe));
            } else {
                if bs > fs {
                    next.push((fs, bs));
                }
                if be < fe {
                    next.push((be, fe));
                }
            }
        }
        windows = next;
    }
    windows.retain(|&(s, e)| e.saturating_sub(s) >= 20);

    let mut ordered: Vec<&PlanTaskFastInput> = tasks.iter().collect();
    ordered.sort_by(|a, b| b.score.cmp(&a.score).then_with(|| a.id.cmp(&b.id)));

    let mut cap_left = daily_cap;
    let mut blocks = Vec::new();
    let mut overload_mins = 0u32;

    for t in ordered {
        let mut rem = t.minutes.clamp(15, 480);
        while rem > 0 {
            let chunk = if rem <= 45 { rem } else if rem - 35 >= 20 { 35 } else { 40 };
            rem = rem.saturating_sub(chunk);
            let mut placed = false;
            if cap_left >= chunk.min(20) && cap_left >= chunk {
                for idx in 0..windows.len() {
                    let (ws, we) = windows[idx];
                    if we.saturating_sub(ws) >= chunk {
                        let end_min = ws + chunk;
                        let rest_start = end_min + 5;
                        if rest_start < we && we - rest_start >= 20 {
                            windows[idx] = (rest_start, we);
                        } else {
                            windows.remove(idx);
                        }
                        cap_left = cap_left.saturating_sub(chunk);
                        blocks.push(PlanBlockFast {
                            task_id: t.id.clone(),
                            title: t.title.clone(),
                            start_min: ws,
                            end_min,
                            minutes: chunk,
                        });
                        placed = true;
                        break;
                    }
                }
            }
            if !placed {
                overload_mins = overload_mins.saturating_add(chunk);
            }
        }
    }

    PlanScheduleFastResult { blocks, overload_mins }
}

pub fn execute_kernel(op: &str, payload: &Value) -> Result<Value, String> {
    match op {
        "cas.eval" => {
            let expr = payload
                .get("expr")
                .and_then(|v| v.as_str())
                .ok_or_else(|| "Missing 'expr' string".to_string())?;
            let res = cas_eval_fast(expr);
            serde_json::to_value(res).map_err(|e| e.to_string())
        }
        "notes.search" => {
            let query = payload
                .get("query")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let limit = payload
                .get("limit")
                .and_then(|v| v.as_u64())
                .unwrap_or(25) as usize;
            let docs_val = payload
                .get("docs")
                .cloned()
                .unwrap_or_else(|| Value::Array(Vec::new()));
            let docs: Vec<NoteDoc> = serde_json::from_value(docs_val).map_err(|e| e.to_string())?;
            let hits = rank_notes_fast(query, &docs, limit);
            serde_json::to_value(hits).map_err(|e| e.to_string())
        }
        "fsrs.review" => {
            let s = payload.get("s").and_then(|v| v.as_f64()).unwrap_or(0.4);
            let d = payload.get("d").and_then(|v| v.as_f64()).unwrap_or(5.0);
            let reps = payload.get("reps").and_then(|v| v.as_u64()).unwrap_or(0) as u32;
            let lapses = payload.get("lapses").and_then(|v| v.as_u64()).unwrap_or(0) as u32;
            let elapsed = payload.get("elapsedDays").and_then(|v| v.as_u64()).unwrap_or(0) as u32;
            let rating = payload.get("rating").and_then(|v| v.as_u64()).unwrap_or(3) as u8;
            let ret = payload.get("targetRetention").and_then(|v| v.as_f64()).unwrap_or(0.90);
            let res = fsrs_review_fast(s, d, reps, lapses, elapsed, rating, ret);
            serde_json::to_value(res).map_err(|e| e.to_string())
        }
        "planner.schedule" => {
            let now_min = payload.get("nowMinutes").and_then(|v| v.as_u64()).unwrap_or(480) as u32;
            let cutoff = payload.get("sleepCutoffMin").and_then(|v| v.as_u64()).unwrap_or(1350) as u32;
            let cap = payload.get("dailyCapMins").and_then(|v| v.as_u64()).unwrap_or(240) as u32;
            let busy_val = payload.get("busy").cloned().unwrap_or_else(|| Value::Array(Vec::new()));
            let busy: Vec<(u32, u32)> = serde_json::from_value(busy_val).unwrap_or_default();
            let tasks_val = payload.get("tasks").cloned().unwrap_or_else(|| Value::Array(Vec::new()));
            let tasks: Vec<PlanTaskFastInput> = serde_json::from_value(tasks_val).map_err(|e| e.to_string())?;
            let out = plan_schedule_fast(now_min, cutoff, cap, &busy, &tasks);
            serde_json::to_value(out).map_err(|e| e.to_string())
        }
        _ => Err(format!("Unsupported compute kernel op: {}", op)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cas_precedence_and_errors() {
        let r1 = cas_eval_fast("2 + 3 * (4 + 1)");
        assert!(r1.ok);
        assert_eq!(r1.formatted, "17");

        let r2 = cas_eval_fast("sqrt(16) + 2^3");
        assert!(r2.ok);
        assert_eq!(r2.formatted, "12");

        let div_zero = cas_eval_fast("10 / 0");
        assert!(!div_zero.ok);
        assert!(div_zero.error.unwrap_or_default().contains("zero"));
    }

    #[test]
    fn test_note_ranking_and_kernel_dispatch() {
        let docs = vec![
            NoteDoc {
                id: "n1".into(),
                title: "History Essay".into(),
                body: "Notes about trade routes".into(),
                tags: vec!["humanities".into()],
            },
            NoteDoc {
                id: "n2".into(),
                title: "Physics Thermodynamics".into(),
                body: "Entropy and work delta W = F * d".into(),
                tags: vec!["physics".into()],
            },
        ];
        let hits = rank_notes_fast("thermodynamics entropy", &docs, 5);
        assert_eq!(hits.len(), 1);
        assert_eq!(hits[0].id, "n2");

        let res = execute_kernel("cas.eval", &serde_json::json!({ "expr": "(6 + 4) / 2" }))
            .expect("kernel cas.eval");
        assert_eq!(res["ok"], Value::Bool(true));
        assert_eq!(res["formatted"], Value::String("5".to_string()));
    }

    #[test]
    fn test_fsrs_review_monotonic_and_bounded() {
        let r1 = fsrs_review_fast(2.5, 5.0, 2, 0, 2, 1, 0.90);
        let r2 = fsrs_review_fast(2.5, 5.0, 2, 0, 2, 2, 0.90);
        let r3 = fsrs_review_fast(2.5, 5.0, 2, 0, 2, 3, 0.90);
        let r4 = fsrs_review_fast(2.5, 5.0, 2, 0, 2, 4, 0.90);
        assert!(r1.s > 0.0 && r3.s > 0.0);
        assert!((1.0..=10.0).contains(&r1.d));
        assert!((1.0..=10.0).contains(&r4.d));
        assert!(r1.interval_days <= r2.interval_days && r2.interval_days <= r3.interval_days && r3.interval_days <= r4.interval_days);
    }

    #[test]
    fn test_plan_schedule_zero_overlap() {
        let busy = vec![(600, 660)];
        let tasks = vec![PlanTaskFastInput { id: "t1".into(), title: "Physics".into(), minutes: 30, score: 80 }];
        let out = plan_schedule_fast(540, 1350, 120, &busy, &tasks);
        assert_eq!(out.blocks.len(), 1);
        assert_eq!(out.blocks[0].start_min, 540);
        assert_eq!(out.overload_mins, 0);
        let res = execute_kernel("planner.schedule", &serde_json::json!({
            "nowMinutes": 540,
            "busy": [[600, 660]],
            "tasks": [{ "id": "t1", "title": "Physics", "minutes": 30, "score": 80 }]
        })).expect("planner kernel");
        assert_eq!(res["overload_mins"], Value::from(0));
    }
}
