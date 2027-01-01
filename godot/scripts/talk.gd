class_name Talk
## A conversation with somebody who has a trouble of their own (Adım 3): data/people.json walked one node at a time.
## A node either routes (the first way whose conditions hold) or speaks (a line, then answers, a "next" or the end).
## Conditions are "name op number", all of them must hold; effects are names from a fixed list, done when the answer
## is picked, never when a line is merely shown again. No expressions are evaluated from the file.
const OPS := ["==", "!=", ">=", "<=", ">", "<"]
static var book_: Dictionary
static func book() -> Dictionary:
	if book_.is_empty(): book_ = JSON.parse_string(FileAccess.get_file_as_string("res://data/people.json"))
	return book_
var key := ""; var at := ""; var facts: Callable; var act: Callable ## who, the node spoken now, what is true, what an answer does
func _init(who: String, facts_: Callable, act_: Callable) -> void: key = who; facts = facts_; act = act_
func nodes() -> Dictionary: return book().people[key].nodes

static func holds(conds: Array, f: Dictionary) -> bool:
	for c: String in conds:
		var p := c.split(" "); if p.size() != 3 or not f.has(p[0]): return false
		var a := float(f[p[0]]); var b := float(p[2])
		match p[1]:
			"==": if a != b: return false
			"!=": if a == b: return false
			">=": if a < b: return false
			"<=": if a > b: return false
			">": if a <= b: return false
			"<": if a >= b: return false
			_: return false
	return true

## Goes to a node, through any routing, and does what the node itself does. The node that speaks, {} at the end.
func go(id: String) -> Dictionary:
	for hop in 12:
		var n: Dictionary = nodes().get(id, {}); if n.is_empty(): at = ""; return {}
		if n.has("route"):
			var f: Dictionary = facts.call(key); id = ""
			for way: Dictionary in n.route: if holds(way.get("if", []), f): id = way.to; break
			continue
		for e: String in n.get("do", []): act.call(key, e)
		at = id if n.has("line") else ""; return n if n.has("line") else {}
	at = ""; return {}
func start() -> Dictionary: return go(book().people[key].start)
func line() -> String: return nodes()[at].line if at else ""
## The answers that can be given now: [{text, i}], or one that leads on, or none at the end of the talk.
func answers() -> Array:
	if at == "": return []
	var n: Dictionary = nodes()[at]; var f: Dictionary = facts.call(key); var out := []
	for i in n.get("choices", []).size(): var c: Dictionary = n.choices[i]; if holds(c.get("if", []), f): out.append({text = c.text, i = i})
	if out.is_empty() and n.has("next"): out.append({text = "Devam", i = -1})
	return out
## An answer is given: its price is paid here, once. True while somebody still speaks.
func pick(i: int) -> bool:
	if at == "": return false
	var n: Dictionary = nodes()[at]
	if i < 0: return not go(n.get("next", "")).is_empty()
	var c: Dictionary = n.choices[i]
	if not holds(c.get("if", []), facts.call(key)): return true
	for e: String in c.get("do", []): act.call(key, e)
	return not go(c.to).is_empty()

## What is wrong with the file: missing targets, dead ends, nodes nobody reaches, names nobody declared.
static func problems() -> Array:
	var out := []; var b := book(); var vars: Array = b.get("vars", []); var effects: Array = b.get("effects", [])
	var conds := func(who: String, id: String, list: Array) -> void:
		for c: String in list:
			var p := c.split(" ")
			if p.size() != 3 or not p[1] in OPS or not p[2].is_valid_float(): out.append("%s/%s: koşul okunmuyor: %s" % [who, id, c])
			elif not p[0] in vars: out.append("%s/%s: tanımsız değişken: %s" % [who, id, p[0]])
	for who: String in b.people:
		var g: Dictionary = b.people[who]; var nodes_: Dictionary = g.nodes; var seen := {}; var todo := [g.start]
		if not nodes_.has(g.start): out.append("%s: başlangıç düğümü yok" % who)
		while todo:
			var id: String = todo.pop_back(); if seen.has(id) or not nodes_.has(id): continue
			seen[id] = true; var n: Dictionary = nodes_[id]
			for way: Dictionary in n.get("route", []): todo.append(way.to)
			for c: Dictionary in n.get("choices", []): todo.append(c.to)
			if n.has("next"): todo.append(n.next)
		for id: String in nodes_:
			var n: Dictionary = nodes_[id]
			if not seen.has(id): out.append("%s/%s: ulaşılmıyor" % [who, id])
			for e: String in n.get("do", []): if not e in effects: out.append("%s/%s: tanımsız etki: %s" % [who, id, e])
			if n.has("route"):
				if n.route.is_empty() or n.route[-1].has("if"): out.append("%s/%s: yönlendirmenin koşulsuz son yolu yok" % [who, id])
				for way: Dictionary in n.route:
					if not nodes_.has(way.to): out.append("%s/%s: hedef yok: %s" % [who, id, way.to])
					conds.call(who, id, way.get("if", []))
				continue
			if not n.has("line") and not n.get("end", false): out.append("%s/%s: ne konuşuyor ne bitiyor" % [who, id])
			if n.has("line") and not n.has("choices") and not n.has("next") and not n.get("end", false): out.append("%s/%s: çıkışı yok" % [who, id])
			if n.has("next") and not nodes_.has(n.next): out.append("%s/%s: hedef yok: %s" % [who, id, n.next])
			if n.has("choices") and not n.choices.any(func(c: Dictionary) -> bool: return not c.has("if")): out.append("%s/%s: her cevabı koşullu, cevapsız kalabilir" % [who, id])
			for c: Dictionary in n.get("choices", []):
				if not nodes_.has(c.to): out.append("%s/%s: hedef yok: %s" % [who, id, c.to])
				conds.call(who, id, c.get("if", []))
				for e: String in c.get("do", []): if not e in effects: out.append("%s/%s: tanımsız etki: %s" % [who, id, e])
	return out
