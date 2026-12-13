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
}
