/* ============================================================
   FOUNDRY, content model
   ============================================================ */

window.FOUNDRY_DATA = (function () {
  "use strict";

  const languages = {
    cpp: {
      id: "cpp",
      name: "C++",
      short: "C++",
      accent: "gold",
      index: "01",
      tagline: "Own the bytes. Move with intent.",
      description: "Stack frames, references, containers, and the why behind every ampersand."
    },
    python: {
      id: "python",
      name: "Python",
      short: "Py",
      accent: "patina",
      index: "02",
      tagline: "Fewer braces. More intent.",
      description: "Bindings, comprehensions and maps, the shapes behind the syntax."
    },
    java: {
      id: "java",
      name: "Java",
      short: "Jv",
      accent: "gold",
      index: "03",
      tagline: "Types first. Then tricks.",
      description: "Parsing, references and polymorphism, the three places Java surprises beginners."
    },
    js: {
      id: "js",
      name: "JavaScript",
      short: "JS",
      accent: "patina",
      index: "04",
      tagline: "One thread. Many queues.",
      description: "Coercion, array fluency, and why setTimeout lies about zero."
    },
    c: {
      id: "c",
      name: "C",
      short: "C",
      accent: "gold",
      index: "05",
      tagline: "The machine, spelled out.",
      description: "Pointers, arrays and manual memory, the layer every runtime sits on."
    },
    git: {
      id: "git",
      name: "Git",
      short: "Git",
      accent: "patina",
      index: "06",
      tagline: "History you can rewind.",
      description: "Commits, branches and three kinds of undo, version control without the fear."
    },
    sql: {
      id: "sql",
      name: "SQL",
      short: "SQL",
      accent: "gold",
      index: "07",
      tagline: "Ask the data directly.",
      description: "Joins, NULLs and grouping, the three places queries quietly go wrong."
    },
    bash: {
      id: "bash",
      name: "Shell",
      short: "Sh",
      accent: "patina",
      index: "08",
      tagline: "Small commands, long pipes.",
      description: "Paths, exit codes and pipelines, the everyday grammar of the terminal."
    },
    ts: {
      id: "ts",
      name: "TypeScript",
      short: "TS",
      accent: "gold",
      index: "09",
      tagline: "Types you can trust.",
      description: "Narrowing, structural typing and the compiler as a second reader."
    },
    rust: {
      id: "rust",
      name: "Rust",
      short: "Rust",
      accent: "patina",
      index: "10",
      tagline: "Ownership is the whole story.",
      description: "Moves, borrows and Result, memory safety without a garbage collector."
    },
    go: {
      id: "go",
      name: "Go",
      short: "Go",
      accent: "gold",
      index: "11",
      tagline: "Boring on purpose.",
      description: "Zero values, channels and defers, concurrency that stays readable."
    },
    logic: {
      id: "logic",
      name: "Bits & Logic",
      short: "Bit",
      accent: "patina",
      index: "12",
      tagline: "Ones and zeros, made visible.",
      description: "Binary counting, bitwise masks and boolean gates, the layer under every branch you write."
    },
    db: {
      id: "db",
      name: "Databases",
      short: "DB",
      accent: "gold",
      index: "13",
      tagline: "Schema first, rows second.",
      description: "Tables, keys, constraints and indexes, how a database keeps its promises."
    }
  };

  const challenges = [
    {
      id: "cpp-value",
      lang: "cpp",
      type: "Predict output",
      title: "The copy that never came back",
      level: 1,
      xp: 20,
      prompt: "A value parameter gets a copy. Read the program, then choose what lands on stdout.",
      code: [
        "#include <iostream>",
        "",
        "void bump(int n) {",
        "  n += 1;",
        "}",
        "",
        "int main() {",
        "  int n = 4;",
        "  bump(n);",
        "  std::cout << n;",
        "}"
      ].join("\n"),
      options: ["4", "5", "6", "Compile error"],
      answer: 0,
      explain: "`bump` receives a copy of n. The increment touches the copy, the copy dies with the call, and main still holds 4. Pass `int&` if you want to mutate the caller's object."
    },
    {
      id: "cpp-vector",
      lang: "cpp",
      type: "Trace the container",
      title: "Push back, then look twice",
      level: 2,
      xp: 25,
      prompt: "Two elements go in, one is pushed. What does the program print?",
      code: [
        "#include <iostream>",
        "#include <vector>",
        "",
        "int main() {",
        "  std::vector<int> v{2, 4};",
        "  v.push_back(6);",
        "  std::cout << v.size() << \":\" << v[2];",
        "}"
      ].join("\n"),
      options: ["2:6", "3:6", "3:0", "Undefined behaviour"],
      answer: 1,
      explain: "push_back appends at the end: the vector now holds 2, 4, 6. size() is 3 and v[2] is 6. Indices are zero-based, the third element is index 2."
    },
    {
      id: "cpp-loop",
      lang: "cpp",
      type: "Spot the edge",
      title: "Less than, not less or equal",
      level: 2,
      xp: 25,
      prompt: "Add the numbers produced by the loop. What is printed?",
      code: [
        "#include <iostream>",
        "",
        "int main() {",
        "  int total = 0;",
        "  for (int i = 1; i < 5; ++i) {",
        "    total += i;",
        "  }",
        "  std::cout << total;",
        "}"
      ].join("\n"),
      options: ["10", "14", "15", "4"],
      answer: 0,
      explain: "The loop runs for i = 1, 2, 3, 4. Their sum is 10. The `< 5` boundary excludes 5; changing it to `<= 5` would print 15."
    },
    {
      id: "py-alias",
      lang: "python",
      type: "Predict output",
      title: "Two names, one list",
      level: 1,
      xp: 20,
      prompt: "Assignment does not copy. Choose the value printed by the final line.",
      code: [
        "a = [1, 2, 3]",
        "b = a",
        "b.append(4)",
        "print(len(a))"
      ].join("\n"),
      options: ["3", "4", "5", "TypeError"],
      answer: 1,
      explain: "b is another name for the same list object. Appending through b changes the list that a sees too. Use `b = a.copy()` when you want an independent list."
    },
    {
      id: "py-comp",
      lang: "python",
      type: "Trace the expression",
      title: "Filter, then square",
      level: 2,
      xp: 25,
      prompt: "What list does this comprehension build?",
      code: [
        "squares = [n * n for n in range(5) if n % 2]",
        "print(squares)"
      ].join("\n"),
      options: ["[0, 1, 4, 9, 16]", "[1, 9]", "[0, 4, 16]", "[1, 4, 9, 16]"],
      answer: 1,
      explain: "range(5) produces 0–4. The filter keeps odd numbers (1, 3), then squares them: [1, 9]. The filter runs before the expression is evaluated for each kept item."
    },
    {
      id: "py-counter",
      lang: "python",
      type: "Predict output",
      title: "Count the a's",
      level: 2,
      xp: 25,
      prompt: "Counter tallies every character. How many times does the letter a appear?",
      code: [
        "from collections import Counter",
        "",
        "c = Counter(\"abracadabra\")",
        "print(c[\"a\"])"
      ].join("\n"),
      options: ["4", "5", "2", "KeyError"],
      answer: 1,
      explain: "abracadabra contains five a's. Counter is a dict subclass, and a missing key returns 0 instead of raising, but here the key exists."
    },
    {
      id: "java-promo",
      lang: "java",
      type: "Predict output",
      title: "The division promotion",
      level: 1,
      xp: 20,
      prompt: "One operand is a double. What does Java print?",
      code: [
        "public class Main {",
        "  public static void main(String[] args) {",
        "    int x = 7;",
        "    double y = 2;",
        "    System.out.println(x / y);",
        "  }",
        "}"
      ].join("\n"),
      options: ["3", "3.5", "4", "Compile error"],
      answer: 1,
      explain: "When one operand is a double, the other is promoted to double before division. 7 / 2.0 is 3.5. Integer division only truncates when both operands are integers."
    },
    {
      id: "java-ref",
      lang: "java",
      type: "Spot the alias",
      title: "The array is shared",
      level: 2,
      xp: 25,
      prompt: "Two variables hold the same array. What prints?",
      code: [
        "public class Main {",
        "  public static void main(String[] args) {",
        "    int[] a = {1, 2, 3};",
        "    int[] b = a;",
        "    b[0] = 9;",
        "    System.out.println(a[0]);",
        "  }",
        "}"
      ].join("\n"),
      options: ["1", "9", "0", "Compile error"],
      answer: 1,
      explain: "a and b reference the same array object. Mutating through b is visible through a. Use Arrays.copyOf when you need an independent array."
    },
    {
      id: "java-poly",
      lang: "java",
      type: "Trace dispatch",
      title: "Declared type, real object",
      level: 3,
      xp: 30,
      prompt: "The variable is a Probe, the object is a Thermo. Which read() runs?",
      code: [
        "class Probe {",
        "  String read() { return \"base\"; }",
        "}",
        "",
        "class Thermo extends Probe {",
        "  String read() { return \"temp\"; }",
        "}",
        "",
        "Probe p = new Thermo();",
        "System.out.println(p.read());"
      ].join("\n"),
      options: ["base", "temp", "Compile error", "null"],
      answer: 1,
      explain: "Instance methods dispatch on the runtime type of the object, not the declared type of the variable. The object is a Thermo, so Thermo.read() runs."
    },
    {
      id: "js-null",
      lang: "js",
      type: "Predict output",
      title: "The null anomaly",
      level: 1,
      xp: 20,
      prompt: "What does JavaScript report for the type of null?",
      code: [
        "console.log(typeof null);",
        "console.log(typeof []);"
      ].join("\n"),
      options: ["\"null\" / \"array\"", "\"object\" / \"object\"", "\"object\" / \"array\"", "\"undefined\" / \"object\""],
      answer: 1,
      explain: "Both print \"object\". typeof null returning \"object\" is a long-standing bug kept for compatibility. Arrays are objects too; use Array.isArray() to identify them."
    },
    {
      id: "js-chain",
      lang: "js",
      type: "Trace the chain",
      title: "Even numbers, times ten",
      level: 2,
      xp: 25,
      prompt: "Read the chain from left to right. What lands in the console?",
      code: [
        "const out = [1, 2, 3, 4]",
        "  .filter(n => n % 2 === 0)",
        "  .map(n => n * 10);",
        "",
        "console.log(out);"
      ].join("\n"),
      options: ["[10, 20, 30, 40]", "[20, 40]", "[2, 4]", "[10, 30]"],
      answer: 1,
      explain: "filter keeps the even numbers 2 and 4; map then multiplies each by 10. The result is [20, 40]. Each method returns a new array, so the chain stays pure."
    },
    {
      id: "js-queue",
      lang: "js",
      type: "Trace the runtime",
      title: "Sync, micro, macro",
      level: 3,
      xp: 30,
      prompt: "Promises and timeouts queue differently. Choose the exact log order.",
      code: [
        "console.log(\"A\");",
        "setTimeout(() => console.log(\"B\"), 0);",
        "Promise.resolve().then(() => console.log(\"C\"));",
        "console.log(\"D\");"
      ].join("\n"),
      options: ["A B C D", "A D B C", "A D C B", "A C D B"],
      answer: 2,
      explain: "Synchronous code runs first: A, D. The promise callback is a microtask and runs before the timer callback, which is a macrotask: C, then B. Hence A D C B."
    },
    {
      id: "c-ptr",
      lang: "c",
      type: "Trace the pointer",
      title: "Arithmetic moves in elements",
      level: 2,
      xp: 25,
      prompt: "Pointer arithmetic is measured in elements, not bytes. What is printed?",
      code: [
        "#include <stdio.h>",
        "",
        "int main(void) {",
        "  int a[3] = {10, 20, 30};",
        "  int *p = a;",
        "  printf(\"%d\", *(p + 2));",
        "}"
      ].join("\n"),
      options: ["10", "20", "30", "The address of a[2]"],
      answer: 2,
      explain: "p + 2 advances two ints past the first element, landing on a[2]. Dereferencing prints 30. The compiler scales the offset by sizeof(int) for you."
    },
    {
      id: "c-string",
      lang: "c",
      type: "Predict output",
      title: "Length versus size",
      level: 2,
      xp: 25,
      prompt: "C strings end in a NUL byte. Two functions count differently. What is printed?",
      code: [
        "#include <stdio.h>",
        "#include <string.h>",
        "",
        "int main(void) {",
        "  char s[] = \"hi\";",
        "  printf(\"%zu %zu\", strlen(s), sizeof(s));",
        "}"
      ].join("\n"),
      options: ["2 2", "2 3", "3 3", "Compile error"],
      answer: 1,
      explain: "strlen counts characters before the terminator: 2. sizeof counts the whole array, and the array was sized to fit \"hi\" plus '\\0': 3."
    },
    {
      id: "c-free",
      lang: "c",
      type: "Spot the hazard",
      title: "The pointer outlives the block",
      level: 3,
      xp: 30,
      prompt: "free returns the memory to the allocator. What happens to p?",
      code: [
        "int *p = malloc(sizeof(int));",
        "*p = 7;",
        "free(p);",
        "// p still holds the old address"
      ].join("\n"),
      options: ["p becomes NULL automatically", "p dangles, using it is undefined behaviour", "free also sets *p to 0", "p now points at a new block"],
      answer: 1,
      explain: "free releases the block but cannot change your pointer, so p still holds the old address. Reading or writing through that dangling pointer, and freeing it twice, is undefined behaviour. Assign NULL after free to fail loudly."
    },
    {
      id: "git-staged",
      lang: "git",
      type: "Read the repo",
      title: "What went into the commit",
      level: 1,
      xp: 20,
      prompt: "Two files were edited, one was staged. What did the commit record?",
      code: [
        "$ git status",
        "  modified: app.c",
        "  modified: readme.txt",
        "",
        "$ git add app.c",
        "$ git commit -m \"fix input handling\"",
        "",
        "$ git status",
        "nothing to commit, working tree clean"
      ].join("\n"),
      options: ["Every modified file", "Only the staged changes in app.c", "app.c and readme.txt, minus the staging area", "Nothing until you push"],
      answer: 1,
      explain: "git commit records the staged snapshot, here, app.c only. The readme.txt edit stays in the working tree until you add it. The clean status means those staged changes are now committed."
    },
    {
      id: "git-branch",
      lang: "git",
      type: "Trace the graph",
      title: "The branch that stayed behind",
      level: 2,
      xp: 25,
      prompt: "A commit is made on a new branch, then you switch back. What does main's log show?",
      code: [
        "$ git switch -c feature/login",
        "Switched to a new branch 'feature/login'",
        "",
        "$ git commit -m \"add login form\"",
        "$ git switch main",
        "$ git log --oneline -1"
      ].join("\n"),
      options: ["add login form", "The commit main pointed at before the branch", "An error: main was deleted", "Both commits"],
      answer: 1,
      explain: "The new commit moved the feature/login label; main never moved. main still points at its previous commit until you merge the branch."
    },
    {
      id: "git-reset",
      lang: "git",
      type: "Choose the undo",
      title: "Soft reset, hard consequences",
      level: 3,
      xp: 30,
      prompt: "You regret a commit but want to keep the work staged. What does --soft leave behind?",
      code: [
        "$ git commit -m \"wip: broken layout\"",
        "$ git reset --soft HEAD~1",
        "$ git status",
        "Changes to be committed:",
        "  modified: layout.css"
      ].join("\n"),
      options: ["Nothing, the edits are deleted", "The branch moved back and the edits are staged", "The branch moved back and the edits are unstaged", "The commit is pushed back to origin"],
      answer: 1,
      explain: "--soft moves only the branch pointer; the index keeps the changes staged. --mixed (the default) would also unstage them, and --hard would overwrite the working tree."
    },
    {
      id: "sql-count",
      lang: "sql",
      type: "Predict output",
      title: "Two counts, one NULL",
      level: 1,
      xp: 20,
      prompt: "scores holds 10, NULL and 30. What do the two counts return?",
      code: [
        "-- scores: (10), (NULL), (30)",
        "SELECT COUNT(*) FROM scores;",
        "SELECT COUNT(score) FROM scores;"
      ].join("\n"),
      options: ["3 and 3", "2 and 2", "3 and 2", "NULL and NULL"],
      answer: 2,
      explain: "COUNT(*) counts rows, including the NULL one. COUNT(score) counts only non-NULL values, so it returns 2. NULL is unknown, and aggregates skip it."
    },
    {
      id: "sql-leftjoin",
      lang: "sql",
      type: "Trace the join",
      title: "The student with no grades",
      level: 2,
      xp: 25,
      prompt: "Alice has 2 grades, Ben 1, Cara none. How many rows does the LEFT JOIN produce?",
      code: [
        "SELECT s.name, g.score",
        "FROM students AS s",
        "LEFT JOIN grades AS g",
        "  ON g.student_id = s.id;"
      ].join("\n"),
      options: ["3", "4", "5", "0"],
      answer: 1,
      explain: "Alice contributes 2 rows, Ben 1, and Cara 1 row padded with NULL because LEFT JOIN keeps every left-side student. Total 4. An INNER JOIN would have returned 3."
    },
    {
      id: "sql-having",
      lang: "sql",
      type: "Read the clause",
      title: "After the groups exist",
      level: 2,
      xp: 25,
      prompt: "WHERE and HAVING look alike but run at different times. What does HAVING test here?",
      code: [
        "SELECT team, COUNT(*) AS runners",
        "FROM race",
        "GROUP BY team",
        "HAVING COUNT(*) > 2;"
      ].join("\n"),
      options: ["Individual rows before grouping", "Groups after aggregation", "The sort order", "The column names"],
      answer: 1,
      explain: "WHERE filters rows before GROUP BY; HAVING filters grouped results after aggregation. That is why HAVING can test COUNT(*), which does not exist until groups are formed."
    },
    {
      id: "bash-exit",
      lang: "bash",
      type: "Predict output",
      title: "The exit code of false",
      level: 1,
      xp: 20,
      prompt: "Every command reports a number. What does the shell print?",
      code: [
        "$ false",
        "$ echo $?"
      ].join("\n"),
      options: ["0", "1", "\"false\"", "Nothing: $? is undefined"],
      answer: 1,
      explain: "Exit code 0 means success; false always exits 1. $? holds the status of the last command, which is how &&, || and CI decide what happened."
    },
    {
      id: "bash-pipe",
      lang: "bash",
      type: "Read the flag",
      title: "Count, don't print",
      level: 2,
      xp: 25,
      prompt: "grep usually prints matching lines. What does -c change?",
      code: [
        "$ grep -c ERROR server.log",
        "3"
      ].join("\n"),
      options: ["It prints every matching line", "It prints the number of matching lines", "It prints the file name", "It returns the previous exit code"],
      answer: 1,
      explain: "-c counts matching lines instead of printing them. Drop the flag to see the lines themselves; add -n to include line numbers."
    },
    {
      id: "bash-glob",
      lang: "bash",
      type: "Trace the loop",
      title: "The shell expands first",
      level: 3,
      xp: 30,
      prompt: "The glob is expanded before the loop runs. What does each iteration print?",
      code: [
        "$ for f in *.md; do echo \"$f\"; done"
      ].join("\n"),
      options: ["The contents of every .md file", "Each .md file name, one per line", "The literal string *.md", "An error if a file name has spaces"],
      answer: 1,
      explain: "The shell replaces *.md with the matching file names before for runs, so f takes each name in turn. Edge case: with no matches, the literal *.md survives, a classic shell gotcha."
    },
    {
      id: "ts-narrow",
      lang: "ts",
      type: "Predict output",
      title: "One value, two branches",
      level: 1,
      xp: 20,
      prompt: "typeof narrows the union inside the branch. What does the program print?",
      code: [
        "function label(v: string | number) {",
        "  if (typeof v === \"number\") {",
        "    return v * 2;",
        "  }",
        "  return v.length;",
        "}",
        "",
        "console.log(label(3), label(\"hi\"));"
      ].join("\n"),
      options: ["6 2", "2 6", "Compile error", "\"3hi\""],
      answer: 0,
      explain: "Inside the number branch only number methods exist, so 3 * 2 is 6. Outside it, v is narrowed to string and \"hi\".length is 2. The union never leaks into a member call."
    },
    {
      id: "ts-excess",
      lang: "ts",
      type: "Spot the shape",
      title: "Extra keys are not a gift",
      level: 2,
      xp: 25,
      prompt: "Point has exactly two members. Does this file compile?",
      code: [
        "type Point = { x: number; y: number };",
        "",
        "const p: Point = { x: 1, y: 2, z: 3 };"
      ].join("\n"),
      options: ["It compiles; z is ignored", "Compile error: z does not exist in Point", "z becomes an optional member", "It fails only at runtime"],
      answer: 1,
      explain: "Object literals get an excess-property check: every key must exist on the target type. Structural typing still allows variables with extra members, but a fresh literal is stricter."
    },
    {
      id: "ts-any",
      lang: "ts",
      type: "Predict output",
      title: "any switches checking off",
      level: 3,
      xp: 30,
      prompt: "The array is typed any. What does console.log print?",
      code: [
        "let total: number = 0;",
        "const values: any[] = [1, \"2\", 3];",
        "",
        "for (const v of values) {",
        "  total += v;",
        "}",
        "",
        "console.log(total);"
      ].join("\n"),
      options: ["6", "\"123\"", "\"12 3\"", "TypeError at runtime"],
      answer: 1,
      explain: "any opts out of the type system, so `total += v` is unchecked. JS then evaluates 1 + \"2\" as \"12\" and \"12\" + 3 as \"123\". The declared type number was never enforced."
    },
    {
      id: "rust-own",
      lang: "rust",
      type: "Spot the edge",
      title: "The value that moved",
      level: 1,
      xp: 20,
      prompt: "Assigning a String hands over ownership. What happens?",
      code: [
        "fn main() {",
        "    let name = String::from(\"codeez\");",
        "    let alias = name;",
        "    println!(\"{}\", name);",
        "}"
      ].join("\n"),
      options: ["It prints codeez", "Compile error: name was moved", "It prints an empty line", "It panics at runtime"],
      answer: 1,
      explain: "`let alias = name` moves the String; name is no longer valid. The compiler rejects the later use. Clone it on purpose, or borrow with `&name` instead of moving."
    },
    {
      id: "rust-borrow",
      lang: "rust",
      type: "Trace the borrow",
      title: "Borrows end at last use",
      level: 2,
      xp: 25,
      prompt: "One mutable borrow, then a read. Does this compile, and what prints?",
      code: [
        "fn main() {",
        "    let mut score = 0;",
        "    let bump = &mut score;",
        "    *bump += 1;",
        "    println!(\"{}\", score);",
        "}"
      ].join("\n"),
      options: ["0", "1", "Compile error: two mutable borrows", "Panic"],
      answer: 1,
      explain: "With non-lexical lifetimes the borrow ends at its last use, the `*bump += 1` line, so reading score afterwards is fine. Hold bump across the println and the compiler would object."
    },
    {
      id: "rust-result",
      lang: "rust",
      type: "Predict output",
      title: "Errors are return values",
      level: 3,
      xp: 30,
      prompt: "parse returns a Result, not a thrown error. What prints?",
      code: [
        "fn parse(text: &str) -> Result<i32, std::num::ParseIntError> {",
        "    text.parse()",
        "}",
        "",
        "fn main() {",
        "    match parse(\"42\") {",
        "        Ok(n) => println!(\"ok {n}\"),",
        "        Err(_) => println!(\"bad\"),",
        "    }",
        "}"
      ].join("\n"),
      options: ["ok 42", "bad", "Compile error", "Panic"],
      answer: 0,
      explain: "\"42\" parses to Ok(42), so the Ok arm runs and prints ok 42. Recoverable errors are ordinary values in Rust; match (or `?`) decides what happens next."
    },
    {
      id: "go-nilmap",
      lang: "go",
      type: "Spot the edge",
      title: "The zero map is read-only",
      level: 1,
      xp: 20,
      prompt: "counts was declared but never made. What happens?",
      code: [
        "var counts map[string]int",
        "counts[\"a\"]++"
      ].join("\n"),
      options: ["The entry becomes 1", "Panic: assignment to entry in nil map", "It compiles but does nothing", "Compile error"],
      answer: 1,
      explain: "A nil map reads like an empty map, counts[\"a\"] is 0, but writes panic. Call `make(map[string]int)` first. This is the zero-value trap every Go beginner meets."
    },
    {
      id: "go-chan",
      lang: "go",
      type: "Trace the order",
      title: "Send waits for receive",
      level: 2,
      xp: 25,
      prompt: "The channel is unbuffered. What is the print order?",
      code: [
        "func main() {",
        "    done := make(chan bool)",
        "    go func() {",
        "        fmt.Println(\"worker\")",
        "        done <- true",
        "    }()",
        "    <-done",
        "    fmt.Println(\"main\")",
        "}"
      ].join("\n"),
      options: ["main then worker", "worker then main", "Deadlock", "Compile error"],
      answer: 1,
      explain: "The goroutine prints worker before it sends. The unbuffered send then blocks until main receives, so main's println comes after. The channel is the handshake."
    },
    {
      id: "go-defer",
      lang: "go",
      type: "Predict output",
      title: "Defers unwind backwards",
      level: 3,
      xp: 30,
      prompt: "Three defers are queued in a loop. What prints at return?",
      code: [
        "func main() {",
        "    for i := 0; i < 3; i++ {",
        "        defer fmt.Print(i)",
        "    }",
        "}"
      ].join("\n"),
      options: ["012", "210", "321", "000"],
      answer: 1,
      explain: "Deferred calls run last-in-first-out when the function returns: 2, then 1, then 0. The arguments are captured at defer time, which is why each holds its loop value."
    }
  ];

  const tracks = [
    {
      id: "track-cpp",
      lang: "cpp",
      name: "C++",
      title: "Memory & motion",
      accent: "gold",
      index: "01",
      tagline: "Own the bytes. Move with intent.",
      description: "Start with the stack, graduate to containers and pointers. Understand the cost of every copy.",
      lessons: [
        {
          id: "cpp-l1",
          title: "The stack is a promise",
          time: 7,
          tag: "Foundations",
          summary: "Every function call gets its own frame. Values passed by value are copies; references are aliases into the caller's frame. Knowing which one you asked for is the difference between a bug and a feature.",
          points: [
            "A local variable dies when its frame returns; do not keep a reference to it.",
            "`int` parameters copy. `int&` parameters alias the caller's object.",
            "Use const references for read-only views of expensive objects."
          ],
          code: [
            "void boostCopy(int hp)  { hp += 1; }",
            "void boostRef(int& hp)  { hp += 1; }",
            "",
            "int main() {",
            "  int hp = 4;",
            "  boostCopy(hp);  // copy",
            "  boostRef(hp);   // alias",
            "  std::cout << hp;",
            "}"
          ].join("\n"),
          quiz: {
            q: "What does this program print?",
            options: ["4", "5", "6", "Compile error"],
            answer: 1,
            explain: "boostCopy increments a copy, so hp is still 4. boostRef increments the original, so hp becomes 5. The program prints 5."
          }
        },
        {
          id: "cpp-l2",
          title: "Containers carry weight",
          time: 8,
          tag: "Data",
          summary: "std::vector owns a contiguous block of heap storage. push_back may move that block when capacity runs out, invalidating pointers into it. Size and capacity are related, not equal.",
          points: [
            "`size()` is how many elements live in the vector; `capacity()` is how many fit before reallocating.",
            "Reallocation moves the buffer, so pointers and iterators into it can dangle.",
            "`reserve(n)` avoids repeated reallocations when you know the final size."
          ],
          code: [
            "std::vector<int> v{2, 4};",
            "v.push_back(6);",
            "",
            "std::cout << v.size() << \":\" << v[2];",
            "// 3:6"
          ].join("\n"),
          quiz: {
            q: "When push_back triggers a reallocation, which value is guaranteed to stay the same?",
            options: ["The buffer address", "capacity()", "size()", "All of them"],
            answer: 2,
            explain: "The logical element count stays the same across reallocation; the buffer address and capacity can change. Any pointer into the old buffer becomes invalid."
          }
        },
        {
          id: "cpp-l3",
          title: "Pointers, honestly",
          time: 9,
          tag: "Indirection",
          summary: "A pointer stores an address; a reference is a permanent alias. Pointers can be null and can be reseated. Use a reference when a value must exist; use a pointer when absence is meaningful.",
          points: [
            "`&x` asks for the address; `*p` follows a pointer back to the object.",
            "References cannot be null and cannot be reseated after binding.",
            "Prefer references for required parameters, pointers for optional ones."
          ],
          code: [
            "int x = 7;",
            "int* p = &x;",
            "*p = 9;",
            "std::cout << x;"
          ].join("\n"),
          quiz: {
            q: "What is printed after the pointer write?",
            options: ["7", "9", "0", "Undefined behaviour"],
            answer: 1,
            explain: "p points at x. Writing through p modifies x itself, so the final print is 9. The pointer was never reseated."
          }
        }
      ]
    },
    {
      id: "track-python",
      lang: "python",
      name: "Python",
      title: "Thinking in flows",
      accent: "patina",
      index: "02",
      tagline: "Fewer braces. More intent.",
      description: "Names are bindings, loops are expressions, and dictionaries are maps. Learn to see the object graph behind the indentation.",
      lessons: [
        {
          id: "py-l1",
          title: "Names are sticky notes",
          time: 6,
          tag: "Bindings",
          summary: "Assignment binds a name to an object; it does not copy the object. Two names can point at the same mutable list, which is useful until it is surprising.",
          points: [
            "`b = a` creates a second name for the same object.",
            "Mutation through either name is visible through both.",
            "Use `a.copy()` or `list(a)` for a shallow, independent list."
          ],
          code: [
            "a = [1, 2, 3]",
            "b = a",
            "b.append(4)",
            "print(len(a))"
          ].join("\n"),
          quiz: {
            q: "What does the final line print?",
            options: ["3", "4", "5", "TypeError"],
            answer: 1,
            explain: "a and b reference the same list. Appending through b changes that shared object, so len(a) is 4."
          }
        },
        {
          id: "py-l2",
          title: "Flows, not for-loops",
          time: 7,
          tag: "Expressions",
          summary: "A list comprehension combines a loop, a filter and a transformation into one expression. Read it left to right: build this, for each item, if it passes.",
          points: [
            "The `if` clause filters before the output expression is evaluated.",
            "Comprehensions return a new list; they do not mutate the source.",
            "Keep them to one clear thought. If it needs a comment, use a loop."
          ],
          code: [
            "squares = [n * n for n in range(6) if n % 2]",
            "print(squares)"
          ].join("\n"),
          quiz: {
            q: "Which list is printed?",
            options: ["[0, 1, 4, 9, 16, 25]", "[1, 9, 25]", "[0, 4, 16]", "[1, 3, 5]"],
            answer: 1,
            explain: "range(6) is 0–5. The filter keeps odd values (1, 3, 5), then squares them: 1, 9, 25."
          }
        },
        {
          id: "py-l3",
          title: "Maps and counting",
          time: 8,
          tag: "Data shapes",
          summary: "A dict maps keys to values. The get method supplies a fallback without raising KeyError, the standard pattern for counting and grouping streams of values.",
          points: [
            "`d.get(key, default)` never raises on a missing key.",
            "`d[key] = d.get(key, 0) + 1` is the canonical counter.",
            "`collections.Counter` does this and more when counting is the whole job."
          ],
          code: [
            "counts = {}",
            "for word in [\"code\", \"lab\", \"code\"]:",
            "    counts[word] = counts.get(word, 0) + 1",
            "print(counts[\"code\"])"
          ].join("\n"),
          quiz: {
            q: "How many times is \"code\" counted?",
            options: ["1", "2", "3", "KeyError"],
            answer: 1,
            explain: "\"code\" appears twice. The first pass creates the key with 1; the second reads 1 and stores 2. The key exists, so the final dictionary lookup is safe."
          }
        }
      ]
    },
    {
      id: "track-java",
      lang: "java",
      name: "Java",
      title: "Objects with manners",
      accent: "gold",
      index: "03",
      tagline: "Types first. Then tricks.",
      description: "Static types, shared references and runtime dispatch. Learn why Java's rules are predictable once you know where to look.",
      lessons: [
        {
          id: "java-l1",
          title: "Types before tricks",
          time: 7,
          tag: "Types",
          summary: "Java decides numeric behaviour from the operand types, not the destination variable. Mixing int and double promotes to double; integer-only division truncates.",
          points: [
            "`7 / 2` is 3 because both operands are ints.",
            "`7 / 2.0` is 3.5 because one operand is a double.",
            "Casting after integer division is too late, the precision is already gone."
          ],
          code: [
            "int x = 7;",
            "double y = 2;",
            "System.out.println(x / y);"
          ].join("\n"),
          quiz: {
            q: "What is printed?",
            options: ["3", "3.5", "4", "Compile error"],
            answer: 1,
            explain: "x is promoted to double before the division. 7 / 2.0 is 3.5. The left operand alone does not decide the type; both operands participate."
          }
        },
        {
          id: "java-l2",
          title: "References point",
          time: 8,
          tag: "Objects",
          summary: "An array variable holds a reference, not the array itself. Assignment copies the reference, so two variables can operate on the same object.",
          points: [
            "`b = a` copies the reference, not the array contents.",
            "Mutation through either reference is visible through both.",
            "`Arrays.copyOf(a, a.length)` creates an independent array."
          ],
          code: [
            "int[] a = {1, 2, 3};",
            "int[] b = a;",
            "b[0] = 9;",
            "System.out.println(a[0]);"
          ].join("\n"),
          quiz: {
            q: "What does the final print show?",
            options: ["1", "9", "0", "Compile error"],
            answer: 1,
            explain: "a and b reference the same array. Writing b[0] is writing a[0]. The print shows 9."
          }
        },
        {
          id: "java-l3",
          title: "One interface, many shapes",
          time: 9,
          tag: "Dispatch",
          summary: "The declared type controls what you can call; the runtime type controls which implementation runs. That split is polymorphism, and it is the backbone of extensible Java.",
          points: [
            "Method calls dispatch on the actual object, not the variable's type.",
            "The compiler checks calls against the declared type.",
            "Override methods to change behaviour; overload methods to change signatures."
          ],
          code: [
            "class Probe {",
            "  String read() { return \"base\"; }",
            "}",
            "class Thermo extends Probe {",
            "  String read() { return \"temp\"; }",
            "}",
            "",
            "Probe p = new Thermo();",
            "System.out.println(p.read());"
          ].join("\n"),
          quiz: {
            q: "Which read() implementation runs?",
            options: ["Probe.read", "Thermo.read", "Both", "Compile error"],
            answer: 1,
            explain: "Instance method dispatch uses the runtime type. p refers to a Thermo object, so Thermo.read() runs and prints temp."
          }
        }
      ]
    },
    {
      id: "track-js",
      lang: "js",
      name: "JavaScript",
      title: "The event loop is boss",
      accent: "patina",
      index: "04",
      tagline: "One thread. Many queues.",
      description: "Coercion, array fluency and the async queue. Understand what runs now, what runs next, and why the order matters.",
      lessons: [
        {
          id: "js-l1",
          title: "Loose types, strict consequences",
          time: 7,
          tag: "Coercion",
          summary: "JavaScript coerces types when you use loose equality. Strict equality compares type and value without converting. Learn both traps before they learn you.",
          points: [
            "`==` performs coercion; `===` does not.",
            "`typeof null` is \"object\", a legacy bug kept for compatibility.",
            "Arrays and functions are objects; `Array.isArray` is the reliable check."
          ],
          code: [
            "console.log(\"1\" == 1);",
            "console.log(\"1\" === 1);",
            "console.log(typeof []);"
          ].join("\n"),
          quiz: {
            q: "What does this log, in order?",
            options: ["true / false / object", "true / true / array", "false / false / object", "true / false / array"],
            answer: 0,
            explain: "Loose equality coerces the string to a number and prints true. Strict equality checks the string type and prints false. typeof [] is object."
          }
        },
        {
          id: "js-l2",
          title: "Arrays reward fluency",
          time: 8,
          tag: "Data",
          summary: "filter, map and reduce each return a new value and compose cleanly. Think in transformations rather than index bookkeeping.",
          points: [
            "filter decides which items continue down the chain.",
            "map transforms each surviving item.",
            "reduce folds the stream into one value, given a starting point."
          ],
          code: [
            "const total = [1, 2, 3, 4]",
            "  .filter(n => n % 2 === 0)",
            "  .reduce((a, b) => a + b, 0);",
            "",
            "console.log(total);"
          ].join("\n"),
          quiz: {
            q: "What is the value of total?",
            options: ["4", "6", "10", "[2, 4]"],
            answer: 1,
            explain: "filter keeps 2 and 4; reduce sums them starting from 0. The result is 6."
          }
        },
        {
          id: "js-l3",
          title: "Async is a queue",
          time: 9,
          tag: "Runtime",
          summary: "Synchronous code finishes first. Promise callbacks are microtasks and run before timer callbacks, which are macrotasks. A zero-delay timer still waits.",
          points: [
            "The call stack drains before any queued callback runs.",
            "Microtasks (promises) drain completely before the next macrotask.",
            "setTimeout(fn, 0) schedules a macrotask; it is not immediate."
          ],
          code: [
            "console.log(\"A\");",
            "setTimeout(() => console.log(\"B\"), 0);",
            "Promise.resolve().then(() => console.log(\"C\"));",
            "console.log(\"D\");"
          ].join("\n"),
          quiz: {
            q: "Choose the exact output order.",
            options: ["A B C D", "A D B C", "A D C B", "A C D B"],
            answer: 2,
            explain: "A and D are synchronous. C is a microtask and runs before B, the macrotask. The order is A, D, C, B."
          }
        }
      ]
    },
    {
      id: "track-c",
      lang: "c",
      name: "C",
      title: "Close to the metal",
      accent: "gold",
      index: "05",
      tagline: "The machine, spelled out.",
      description: "Arrays, strings and manual memory. Learn what the runtime of other languages quietly does for you.",
      lessons: [
        {
          id: "c-l1",
          title: "Arrays are addresses",
          time: 7,
          tag: "Memory",
          summary: "An array name is not a container you hand around, in most expressions it decays to a pointer to its first element. sizeof is the exception: inside the array's own scope it reports the whole block.",
          points: [
            "`a[i]` is defined as `*(a + i)`, index arithmetic on an address.",
            "`sizeof(a) / sizeof(a[0])` counts elements only where the array type is visible.",
            "Passing an array to a function passes a pointer; the size is lost."
          ],
          code: [
            "int a[4] = {3, 1, 4, 1};",
            "int *p = a;",
            "printf(\"%d %d\\n\", *p, *(p + 1));",
            "printf(\"%zu\\n\", sizeof(a) / sizeof(a[0]));"
          ].join("\n"),
          quiz: {
            q: "What does the second printf print?",
            options: ["1", "4", "16", "Compile error"],
            answer: 1,
            explain: "sizeof(a) is 16 bytes and sizeof(a[0]) is 4, so the division yields 4, the element count. The pattern only works while the array type is visible; inside a function parameter it is just a pointer."
          }
        },
        {
          id: "c-l2",
          title: "Strings end in zero",
          time: 7,
          tag: "Memory",
          summary: "C has no string type. A string is a char array ending in a NUL byte. strlen walks until it finds that byte; sizeof only knows the size of the block.",
          points: [
            "`strlen` counts characters before the terminator; `sizeof` includes it.",
            "Buffer copies need room for the terminator, off-by-one errors corrupt memory.",
            "`strcpy` cannot check the destination size; prefer bounded copies."
          ],
          code: [
            "char s[] = \"lab\";",
            "printf(\"%zu %zu\\n\", strlen(s), sizeof(s));"
          ].join("\n"),
          quiz: {
            q: "What is printed?",
            options: ["3 3", "3 4", "4 4", "4 3"],
            answer: 1,
            explain: "strlen returns 3, the characters before '\\0'. sizeof returns 4 because the array was sized to fit the terminator too. Sizing buffers with strlen alone is how spills happen."
          }
        },
        {
          id: "c-l3",
          title: "free does not null",
          time: 9,
          tag: "Ownership",
          summary: "malloc hands you a block; free returns it to the allocator. It cannot erase your pointer. After free the pointer dangles, and any read or write through it is undefined behaviour.",
          points: [
            "`free(p)` releases the block; `p` keeps the old address.",
            "Use-after-free and double free are both undefined behaviour.",
            "Set the pointer to NULL after freeing so mistakes fail loudly."
          ],
          code: [
            "int *p = malloc(sizeof(int));",
            "*p = 7;",
            "free(p);",
            "p = NULL;"
          ].join("\n"),
          quiz: {
            q: "Why assign NULL after free?",
            options: ["It releases the memory faster", "It makes an accidental reuse fail loudly instead of corrupting memory", "It frees the block a second time", "The C standard requires it"],
            answer: 1,
            explain: "free cannot touch your variable. Nulling it turns a silent use-after-free into an immediate crash on the line where the mistake lives, far easier to debug than corrupted data elsewhere."
          }
        }
      ]
    },
    {
      id: "track-git",
      lang: "git",
      name: "Git",
      title: "History you can rewind",
      accent: "patina",
      index: "06",
      tagline: "History you can rewind.",
      description: "Commits, branches and three kinds of undo. Learn what Git actually stores so the commands stop feeling like incantations.",
      lessons: [
        {
          id: "git-l1",
          title: "Commits are snapshots",
          time: 6,
          tag: "Model",
          summary: "A commit is a snapshot of the tree plus a pointer to its parent. History is a chain of snapshots, not a pile of diffs. They are computed later, when you ask for them.",
          points: [
            "Each commit records the staged tree, an author, and its parent.",
            "Branches are movable labels on commits; the parent chain is the history.",
            "`git status` compares working tree → index → HEAD."
          ],
          code: [
            "$ git add app.c",
            "$ git commit -m \"fix input handling\"",
            "$ git log --oneline",
            "a1b2c3d fix input handling"
          ].join("\n"),
          quiz: {
            q: "Why is adding before committing enough?",
            options: ["Unstaged edits are included automatically", "The commit snapshots the index, and git add filled it", "Git stores diffs, so order does not matter", "Commits store only file names"],
            answer: 1,
            explain: "git add copies changes into the index. commit folds that snapshot into history with a pointer to the previous commit. Unstaged edits never leave the working tree."
          }
        },
        {
          id: "git-l2",
          title: "Branches are just labels",
          time: 6,
          tag: "Branching",
          summary: "A branch is a pointer to a commit. Creating one is nearly free. HEAD decides which branch you are on; new commits move that label while the others stay put.",
          points: [
            "`git switch -c name` creates a label and moves HEAD to it.",
            "Commits advance the label you are standing on.",
            "Other branches keep pointing where they were. That is isolation."
          ],
          code: [
            "$ git switch -c feature/login",
            "$ git commit -m \"add login form\"",
            "$ git switch main",
            "$ git log --oneline -1"
          ].join("\n"),
          quiz: {
            q: "What does main's log show after switching back?",
            options: ["add login form", "The commit main pointed at before the branch", "An error: main was deleted", "Both commits"],
            answer: 1,
            explain: "The commit moved the feature/login label only. main still points at its previous commit until you merge, so its log shows the older snapshot."
          }
        },
        {
          id: "git-l3",
          title: "Three kinds of undo",
          time: 8,
          tag: "Recovery",
          summary: "git reset moves the branch label. --soft keeps the index, --mixed unstages, --hard overwrites the working tree. Pick the one that matches what you want to keep.",
          points: [
            "`--soft` moves HEAD; changes stay staged.",
            "`--mixed` (default) moves HEAD and unstages; file edits remain.",
            "`--hard` moves HEAD and discards the working-tree edits."
          ],
          code: [
            "$ git commit -m \"wip: broken layout\"",
            "$ git reset --soft HEAD~1",
            "$ git status",
            "Changes to be committed: layout.css"
          ].join("\n"),
          quiz: {
            q: "Which reset keeps your edits staged?",
            options: ["--hard", "--soft", "--mixed", "None: reset always deletes edits"],
            answer: 1,
            explain: "--soft rewinds only the branch pointer; the index still holds the changes as staged. --mixed would unstage them and --hard would throw the working-tree edits away."
          }
        }
      ]
    },
    {
      id: "track-sql",
      lang: "sql",
      pro: true,
      name: "SQL",
      title: "Ask the data directly",
      accent: "gold",
      index: "07",
      tagline: "Ask the data directly.",
      description: "Rows, NULLs and groups. Learn the execution order that makes WHERE and HAVING behave differently.",
      lessons: [
        {
          id: "sql-l1",
          title: "NULL is not a value",
          time: 7,
          tag: "Truth",
          summary: "NULL means unknown, not zero, not an empty string. Comparisons with NULL yield UNKNOWN, filters drop those rows, and COUNT(column) skips them.",
          points: [
            "`= NULL` is never true; use `IS NULL` and `IS NOT NULL`.",
            "`COUNT(*)` counts rows; `COUNT(col)` counts non-NULL values.",
            "WHERE keeps a row only when its predicate is TRUE, UNKNOWN is discarded."
          ],
          code: [
            "SELECT COUNT(*), COUNT(score)",
            "FROM scores;",
            "-- 3  2"
          ].join("\n"),
          quiz: {
            q: "The table holds 10, NULL and 30. What does the pair print?",
            options: ["3 3", "2 2", "3 2", "NULL NULL"],
            answer: 2,
            explain: "COUNT(*) counts all three rows. COUNT(score) skips the NULL, so it returns 2. Any arithmetic involving the NULL row would also yield UNKNOWN."
          }
        },
        {
          id: "sql-l2",
          title: "Joins multiply and pad",
          time: 8,
          tag: "Joins",
          summary: "A join pairs rows that meet the ON condition. INNER JOIN drops unmatched rows; LEFT JOIN keeps every left row and pads missing columns with NULL.",
          points: [
            "One matching grade per student → one row per student.",
            "Several matches → several rows. Joins multiply.",
            "LEFT JOIN emits a NULL-padded row for a student with no grades."
          ],
          code: [
            "SELECT s.name, g.score",
            "FROM students AS s",
            "LEFT JOIN grades AS g",
            "  ON g.student_id = s.id;"
          ].join("\n"),
          quiz: {
            q: "Alice has 2 grades, Ben 1, Cara none. How many rows come back?",
            options: ["3", "4", "5", "0"],
            answer: 1,
            explain: "Alice contributes 2 rows, Ben 1, and Cara 1 NULL-padded row because LEFT JOIN keeps every left-side row. Total: 4. An INNER JOIN would have dropped Cara and returned 3."
          }
        },
        {
          id: "sql-l3",
          title: "Filter rows, then groups",
          time: 8,
          tag: "Aggregation",
          summary: "SQL evaluates FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY. WHERE judges single rows; HAVING judges groups after aggregation.",
          points: [
            "Row conditions belong in WHERE. They run before grouping.",
            "Aggregate conditions belong in HAVING. They run after.",
            "The SELECT list produces one row per surviving group."
          ],
          code: [
            "SELECT team, COUNT(*) AS runners",
            "FROM race",
            "GROUP BY team",
            "HAVING COUNT(*) > 2;"
          ].join("\n"),
          quiz: {
            q: "Where does `COUNT(*) > 2` belong?",
            options: ["In WHERE, before grouping", "In HAVING, after grouping", "In ORDER BY", "Nowhere: it is a syntax error"],
            answer: 1,
            explain: "COUNT(*) does not exist until groups are formed, so the condition must run in HAVING. WHERE can only reference individual rows."
          }
        }
      ]
    },
    {
      id: "track-bash",
      lang: "bash",
      pro: true,
      name: "Shell",
      title: "Small commands, long pipes",
      accent: "patina",
      index: "08",
      tagline: "Small commands, long pipes.",
      description: "Paths, exit codes and pipelines, the three ideas that make the terminal feel predictable.",
      lessons: [
        {
          id: "bash-l1",
          title: "Everything is a path",
          time: 6,
          tag: "Navigation",
          summary: "The shell always sits in a working directory. Relative paths resolve from it; absolute paths start at /. .. is the parent, . is here, ~ is your home.",
          points: [
            "`pwd` prints the working directory; `cd` moves it.",
            "`..` goes up one level; `cd -` returns to the previous directory.",
            "Tab completion is not laziness. It prevents typos that cost minutes."
          ],
          code: [
            "$ pwd",
            "/home/ana/lab",
            "$ cd ..",
            "$ pwd",
            "/home/ana"
          ].join("\n"),
          quiz: {
            q: "You are in /home/ana/lab. Where does `cd ..` take you?",
            options: ["/home/ana/lab", "/home/ana", "/home", "/"],
            answer: 1,
            explain: ".. is the parent of the current directory. From /home/ana/lab that is /home/ana. `cd -` would return you to the lab folder."
          }
        },
        {
          id: "bash-l2",
          title: "Exit codes are truth",
          time: 7,
          tag: "Status",
          summary: "Every command returns a number: 0 for success, anything else for failure. $? holds it, and && / || chain commands on that result.",
          points: [
            "`cmd && next` runs next only when cmd exits 0.",
            "`cmd || fallback` runs the fallback when cmd fails.",
            "Scripts and CI decide pass/fail from these codes. Silence means success."
          ],
          code: [
            "$ grep -q \"todo\" notes.txt && echo \"found\"",
            "found",
            "$ echo $?",
            "0"
          ].join("\n"),
          quiz: {
            q: "When does the right side of `&&` run?",
            options: ["Always", "Only when the left command exits 0", "Only when the left command fails", "When the shell restarts"],
            answer: 1,
            explain: "&& short-circuits on failure: the right side runs only after a success (exit 0). grep -q exits 0 when it finds a match, so the echo fires and $? reports 0."
          }
        },
        {
          id: "bash-l3",
          title: "Pipes pass text",
          time: 8,
          tag: "Composition",
          summary: "A pipe connects stdout of the left command to stdin of the right. Small tools that print lines compose into bigger ones without a script.",
          points: [
            "`ls | wc -l` counts how many entries ls printed.",
            "`grep ERROR log.txt | head` shows the first few matching lines.",
            "Pipes stream, so the slowest command sets the pace."
          ],
          code: [
            "$ ls | wc -l",
            "14",
            "$ grep -c ERROR server.log",
            "3"
          ].join("\n"),
          quiz: {
            q: "What does `grep -c` print?",
            options: ["Each matching line", "The number of matching lines", "The exit code", "The file name"],
            answer: 1,
            explain: "-c counts matching lines instead of printing them. Plain grep prints the lines; -n would add line numbers."
          }
        }
      ]
    },
    {
      id: "track-ts",
      lang: "ts",
      pro: true,
      name: "TypeScript",
      title: "Types you can trust",
      accent: "gold",
      index: "09",
      tagline: "Types you can trust.",
      description: "Narrowing, structural shapes and the honest limits of the compiler.",
      lessons: [
        {
          id: "ts-l1",
          title: "Narrow, don't cast",
          time: 7,
          tag: "Types",
          summary: "A union is a set of possibilities. typeof, `in` and literal checks narrow that set inside a branch, the compiler then lets you use the specific members. A cast does not prove anything; it only silences the checker.",
          points: [
            "`typeof v === \"number\"` narrows a primitive union inside the branch.",
            "`\"key\" in obj` narrows an object union by shared shape.",
            "`as` asserts a type. Prefer a guard that proves it."
          ],
          code: [
            "function area(shape: { r: number } | { w: number; h: number }) {",
            "  if (\"r\" in shape) return Math.PI * shape.r ** 2;",
            "  return shape.w * shape.h;",
            "}"
          ].join("\n"),
          quiz: {
            q: "Inside the `\"r\" in shape` branch, what does TypeScript know?",
            options: ["shape is unknown", "shape has r: number", "shape is any", "Nothing: in does not narrow"],
            answer: 1,
            explain: "The `in` operator narrows an object union to the members that declare that key, so shape is the circle variant and shape.r is a number. No cast needed."
          }
        },
        {
          id: "ts-l2",
          title: "Shapes, not names",
          time: 7,
          tag: "Structure",
          summary: "TypeScript compares structure, not declared names: any object with matching members fits. Fresh object literals get an extra check. Keys that the target type does not know are rejected at creation.",
          points: [
            "Assignment succeeds when the members line up, whatever the type is called.",
            "Excess-property checks apply to object literals, not to variables.",
            "Optional `?` members may be undefined. Handle them before use."
          ],
          code: [
            "type User = { id: number; nick?: string };",
            "const u: User = { id: 1 };",
            "console.log(u.nick?.length ?? 0);"
          ].join("\n"),
          quiz: {
            q: "nick is missing. What does the program print?",
            options: ["undefined", "0", "NaN", "Compile error"],
            answer: 1,
            explain: "Optional chaining yields undefined, and ?? replaces undefined with 0. Without the ?? the print would be undefined, still legal, just less useful."
          }
        },
        {
          id: "ts-l3",
          title: "any is a switch-off",
          time: 8,
          tag: "Safety",
          summary: "any disables checking and the effect spreads to everything derived from it. unknown is the safe boundary type: a value you must narrow before touching. Types vanish at runtime, the JS that ships has no idea they existed.",
          points: [
            "any removes errors, autocomplete and refactor safety at once.",
            "unknown forces a typeof or shape check before member access.",
            "Types are erased at compile time; tests still matter."
          ],
          code: [
            "const raw: unknown = JSON.parse('{\"n\": 2}');",
            "if (typeof raw === \"object\" && raw && \"n\" in raw) {",
            "  console.log((raw as { n: number }).n * 2);",
            "}"
          ].join("\n"),
          quiz: {
            q: "Why is unknown safer than any at a boundary?",
            options: ["It runs faster", "It refuses member access until you narrow", "It converts JSON automatically", "It is the same thing"],
            answer: 1,
            explain: "unknown accepts any value but permits almost nothing until a guard proves the shape. any permits everything immediately, including the mistake."
          }
        }
      ]
    },
    {
      id: "track-rust",
      lang: "rust",
      pro: true,
      name: "Rust",
      title: "Ownership, made visible",
      accent: "patina",
      index: "10",
      tagline: "Ownership is the whole story.",
      description: "Moves, borrows and Result, the three rules that replace a garbage collector.",
      lessons: [
        {
          id: "rs-l1",
          title: "A move is a hand-off",
          time: 8,
          tag: "Ownership",
          summary: "Every value has exactly one owner. Assigning or passing a non-Copy value like String moves ownership; the old binding becomes invalid. Cloning is explicit because it costs.",
          points: [
            "Assignment of String or Vec moves, it does not copy.",
            "Use after move is a compile error, caught before the program runs.",
            "`clone()` makes a real copy; `&` borrows without one."
          ],
          code: [
            "let a = String::from(\"codeez\");",
            "let b = a;",
            "// println!(\"{a}\"); // error: borrow of moved value",
            "println!(\"{b}\");"
          ].join("\n"),
          quiz: {
            q: "Why does using `a` after `let b = a;` fail?",
            options: ["String is immutable", "a was moved into b", "a is out of scope", "println needs a copy"],
            answer: 1,
            explain: "The String heap data now belongs to b. a is a moved-from binding, and the compiler forbids reading it. Borrow with `&a` if both need access."
          }
        },
        {
          id: "rs-l2",
          title: "Borrow, don't steal",
          time: 8,
          tag: "Borrowing",
          summary: "References borrow without moving: many shared `&T`, or one mutable `&mut T`, never both at once. Borrows end at their last use, so mutate-then-read in sequence is legal.",
          points: [
            "`&T` reads; `&mut T` writes and excludes every other borrow.",
            "Two mutable borrows of one value is a compile error.",
            "Non-lexical lifetimes end a borrow at its last use."
          ],
          code: [
            "let mut n = 0;",
            "let r = &mut n;",
            "*r += 1;",
            "println!(\"{n}\"); // ok, r is no longer used"
          ].join("\n"),
          quiz: {
            q: "What prints here?",
            options: ["0", "1", "Compile error", "Panic"],
            answer: 1,
            explain: "The mutable borrow r ends after `*r += 1`, so the later read of n is fine and shows 1. Keeping r alive across the println would make the borrow overlap and fail."
          }
        },
        {
          id: "rs-l3",
          title: "Errors are values",
          time: 8,
          tag: "Result",
          summary: "Rust does not throw for recoverable errors. Functions return Result<T, E>; `?` propagates an error early; match or unwrap consumes the result. Panics are for bugs, not input.",
          points: [
            "Result is an enum: Ok(T) or Err(E).",
            "`?` returns early with the error, converting it when needed.",
            "`unwrap` panics, fine in tests, risky in a request path."
          ],
          code: [
            "fn parse(s: &str) -> Result<i32, std::num::ParseIntError> {",
            "    s.parse()",
            "}",
            "",
            "match parse(\"7\") {",
            "    Ok(n) => println!(\"{n}\"),",
            "    Err(_) => println!(\"nan\"),",
            "}"
          ].join("\n"),
          quiz: {
            q: "What does `?` do when it meets an Err?",
            options: ["Panics", "Returns the error from the function", "Logs and continues", "Converts it to None"],
            answer: 1,
            explain: "`?` is early return in one character: on Err it returns that error from the enclosing function (converted with From if needed). On Ok it unwraps the value and keeps going."
          }
        }
      ]
    },
    {
      id: "track-go",
      lang: "go",
      pro: true,
      name: "Go",
      title: "Concurrency without ceremony",
      accent: "gold",
      index: "11",
      tagline: "Boring on purpose.",
      description: "Zero values, channels and defers, small rules that keep large programs predictable.",
      lessons: [
        {
          id: "go-l1",
          title: "Zero, not undefined",
          time: 6,
          tag: "Values",
          summary: "Every Go variable starts at a zero value: 0, \"\", false or nil. There is no undefined. Nil maps and slices read fine, but a write to a nil map panics until you make it.",
          points: [
            "Declared variables arrive at their zero value, never garbage.",
            "Reading a nil map returns the zero value for the element type.",
            "Writing needs `make(map[string]int)` first."
          ],
          code: [
            "var scores map[string]int",
            "fmt.Println(scores[\"ana\"]) // 0",
            "scores = make(map[string]int)",
            "scores[\"ana\"] = 9"
          ].join("\n"),
          quiz: {
            q: "What does the first Println show?",
            options: ["0", "nil", "panic", "compile error"],
            answer: 0,
            explain: "A nil map behaves like an empty map for reads, so the missing key yields int's zero value: 0. Only the later write would panic without make."
          }
        },
        {
          id: "go-l2",
          title: "Goroutines meet at channels",
          time: 8,
          tag: "Concurrency",
          summary: "`go` starts a function concurrently and returns immediately. Channels are typed pipes that synchronise: an unbuffered send waits until someone receives. main exiting stops everything.",
          points: [
            "`go f()` does not wait. Main can finish first.",
            "Unbuffered channels rendezvous sender and receiver.",
            "`close(ch)` says no more values; range drains and stops."
          ],
          code: [
            "ch := make(chan string)",
            "go func() { ch <- \"done\" }()",
            "fmt.Println(<-ch)"
          ].join("\n"),
          quiz: {
            q: "What does the receive wait for?",
            options: ["A timer", "The goroutine's send on ch", "Garbage collection", "Nothing: it returns empty"],
            answer: 1,
            explain: "An unbuffered channel hands the value straight from sender to receiver, so `<-ch` blocks until the goroutine sends. That synchronisation is the point."
          }
        },
        {
          id: "go-l3",
          title: "Defers unwind backwards",
          time: 7,
          tag: "Cleanup",
          summary: "defer schedules a call for function return, and queued defers run last-in-first-out. Arguments are evaluated at the defer statement, so loop values are captured immediately.",
          points: [
            "Defers run LIFO when the function returns.",
            "Deferred arguments are captured at defer time.",
            "Defer unlock/close right after acquiring. It survives early returns."
          ],
          code: [
            "for i := 0; i < 3; i++ {",
            "    defer fmt.Print(i)",
            "}",
            "// prints 210"
          ].join("\n"),
          quiz: {
            q: "What is printed?",
            options: ["012", "210", "321", "000"],
            answer: 1,
            explain: "The defers are queued 0, 1, 2 and executed in reverse at return: 2, then 1, then 0. Each call already captured its own i."
          }
        }
      ]
    },
    {
      id: "track-logic",
      lang: "logic",
      name: "Bits & Logic",
      title: "The machine's alphabet",
      accent: "patina",
      index: "12",
      tagline: "Ones and zeros, made visible.",
      description: "Binary counts, bitwise masks and boolean gates, the layer under every branch you write.",
      lessons: [
        {
          id: "logic-l1",
          title: "Count in powers of two",
          time: 7,
          tag: "Binary",
          summary: "A binary number is a row of switches, each worth twice the one to its right. Reading right to left the places are 1, 2, 4, 8, 16 and so on; add the places where a bit is 1 and you have the decimal value. Hex is just shorthand for four bits.",
          points: [
            "Each bit position doubles: 1, 2, 4, 8, 16, 32, 64, 128.",
            "`0b1011` means 8 + 0 + 2 + 1 = 11.",
            "One hex digit packs exactly four bits, so `0xB6` is `0b1011_0110`."
          ],
          code: [
            "0b1011_0110          // 182 in binary",
            "0xB6                 // 182 in hex",
            "128 + 32 + 16 + 4 + 2 = 182"
          ].join("\n"),
          quiz: {
            q: "What decimal value does `0b1101` hold?",
            options: ["11", "13", "14", "26"],
            answer: 1,
            explain: "Add the place values where the bit is 1: 8 + 4 + 0 + 1 = 13. Reading right to left the bits are 1, 0, 1, 1."
          }
        },
        {
          id: "logic-l2",
          title: "Masks and toggles",
          time: 8,
          tag: "Bitwise",
          summary: "Bitwise operators work on every bit at once. AND keeps only the bits that are 1 in both operands, so it reads or clears chosen bits. OR sets bits, XOR flips them, NOT inverts, and shifts move a value to a neighbouring power of two.",
          points: [
            "`a & mask` keeps bits where the mask has 1s.",
            "`a | mask` turns bits on; `a ^ mask` toggles them.",
            "`a << 1` doubles, `a >> 1` halves. Place values shift."
          ],
          code: [
            "const flags = 0b1010;",
            "const low   = flags & 0b0011;  // 0b0010",
            "const set   = flags | 0b0001;  // 0b1011",
            "const flip  = flags ^ 0b1111;  // 0b0101"
          ].join("\n"),
          quiz: {
            q: "What is `0b1100 & 0b1010`?",
            options: ["0b1000", "0b1110", "0b0010", "0b0000"],
            answer: 0,
            explain: "AND outputs 1 only where both inputs are 1. Aligning the nibbles: 1100 & 1010 = 1000, because only the leftmost bit is set in both."
          }
        },
        {
          id: "logic-l3",
          title: "Gates make decisions",
          time: 7,
          tag: "Boolean",
          summary: "Boolean logic is the same algebra without place values: AND needs both sides true, OR needs one, XOR needs exactly one, and NOT flips a single value. Code short-circuits these, the right side may never run.",
          points: [
            "AND (`&&`) is true only when both inputs are true.",
            "OR (`||`) is true when at least one input is true.",
            "XOR is true when the inputs differ; `!` inverts one value."
          ],
          code: [
            "const a = true, b = false;",
            "a && b     // false, AND needs both",
            "a || b     // true , OR needs one",
            "a !== b    // true , XOR: exactly one"
          ].join("\n"),
          quiz: {
            q: "When does XOR return 1?",
            options: ["When both inputs are 1", "When both inputs are 0", "When exactly one input is 1", "Never"],
            answer: 2,
            explain: "XOR is the difference detector: 0 ^ 1 and 1 ^ 0 give 1, while 0 ^ 0 and 1 ^ 1 give 0. It is true only when the inputs disagree."
          }
        }
      ]
    },
    {
      id: "track-db",
      lang: "db",
      pro: true,
      name: "Databases",
      title: "Schema you can defend",
      accent: "gold",
      index: "13",
      tagline: "Schema first, rows second.",
      description: "Tables, keys, constraints and indexes, the shape that keeps data honest.",
      lessons: [
        {
          id: "db-l1",
          title: "Tables, rows and keys",
          time: 7,
          tag: "Model",
          summary: "A table is a typed, unordered set of rows. A primary key is the column, or pair, guaranteed unique and non-null, so every row has an address. A foreign key stores that address in another table and refuses rows that point nowhere.",
          points: [
            "Each row is one entity; each column is one typed fact about it.",
            "A primary key is unique and never null, it identifies the row.",
            "A foreign key must match a key that exists, or the insert is rejected."
          ],
          code: [
            "CREATE TABLE students (",
            "  id   INTEGER PRIMARY KEY,",
            "  name TEXT NOT NULL",
            ");",
            "",
            "CREATE TABLE results (",
            "  student_id INTEGER REFERENCES students(id),",
            "  score      INTEGER CHECK (score BETWEEN 0 AND 100)",
            ");"
          ].join("\n"),
          quiz: {
            q: "What does the primary key guarantee about a row?",
            options: ["It sorts the table by id", "Each row can be identified uniquely", "The table holds exactly one row", "The row can never be updated"],
            answer: 1,
            explain: "A primary key is unique across rows and cannot be NULL, so id 7 names exactly one student. Sorting is ORDER BY's job, not the key's."
          }
        },
        {
          id: "db-l2",
          title: "Constraints are promises",
          time: 8,
          tag: "Integrity",
          summary: "Constraints push rules into the database, where every writer must obey them: NOT NULL forbids missing values, UNIQUE rejects duplicates, CHECK limits a range, and foreign keys keep references honest. App validation guards one door, constraints guard all of them.",
          points: [
            "NOT NULL turns “unknown” from a default into a decision.",
            "UNIQUE builds an index behind the scenes and rejects a second match.",
            "CHECK runs on every insert and update, not just the first."
          ],
          code: [
            "CREATE TABLE users (",
            "  email TEXT NOT NULL UNIQUE,",
            "  age   INTEGER CHECK (age >= 13)",
            ");",
            "",
            "INSERT INTO users VALUES ('ana@uni.edu', 12);  -- CHECK fails",
            "INSERT INTO users VALUES ('ana@uni.edu', 20);  -- duplicate fails"
          ].join("\n"),
          quiz: {
            q: "A second row with an already-used email hits which rule?",
            options: ["NOT NULL", "UNIQUE", "PRIMARY KEY", "CHECK"],
            answer: 1,
            explain: "UNIQUE rejects the duplicate before it lands. NOT NULL is about missing values, CHECK about ranges, and a primary key would only fire if email were declared as one."
          }
        },
        {
          id: "db-l3",
          title: "Normalise, then index",
          time: 8,
          tag: "Schema",
          summary: "Store each fact once: rows reference other rows by key instead of repeating data, so a single update fixes every view. Once the shape is right, indexes earn their keep, a sorted lookup structure that turns a full scan into a seek. They speed reads and slow writes, so index what you filter and join on.",
          points: [
            "Normalising means one fact in one place; joins reassemble the view.",
            "An index trades write cost and storage for faster lookups.",
            "Index the columns your WHERE, JOIN and ORDER BY actually touch."
          ],
          code: [
            "CREATE INDEX idx_results_student ON results(student_id);",
            "",
            "SELECT s.name, AVG(r.score) AS avg_score",
            "FROM students AS s",
            "JOIN results  AS r ON r.student_id = s.id",
            "GROUP BY s.id, s.name;"
          ].join("\n"),
          quiz: {
            q: "What does an index on student_id buy you?",
            options: ["It guarantees unique scores", "Faster lookups on that column, at some write cost", "It stores a second copy of every row", "Nothing until you VACUUM"],
            answer: 1,
            explain: "The index keeps student_id sorted with pointers to its rows, so joins and filters seek instead of scanning. The price is extra storage and slower inserts, which is why you do not index everything."
          }
        }
      ]
    }
  ];

  const parts = [
    {
      id: "led",
      name: "LED",
      glyph: "LED",
      kind: "led",
      tier: "free",
      pin: "D13",
      blurb: "Digital output. The hello world of hardware."
    },
    {
      id: "button",
      name: "Pushbutton",
      glyph: "BTN",
      kind: "button",
      tier: "free",
      pin: "D2",
      blurb: "Digital input with an internal pull-up."
    },
    {
      id: "pot",
      name: "Potentiometer",
      glyph: "POT",
      kind: "pot",
      tier: "free",
      pin: "A0",
      blurb: "Analog input, 0–1023. Turn a knob, read a value."
    },
    {
      id: "resistor",
      name: "Resistor",
      glyph: "R",
      kind: "resistor",
      tier: "free",
      pin: "n/a",
      blurb: "Limits current. Keeps the magic smoke inside."
    },
    {
      id: "servo",
      name: "Servo motor",
      glyph: "SRV",
      kind: "servo",
      tier: "premium",
      pin: "D9",
      blurb: "Position control, roughly 0–180 degrees."
    },
    {
      id: "oled",
      name: "OLED display",
      glyph: "OLED",
      kind: "oled",
      tier: "premium",
      pin: "I2C",
      blurb: "128×64 pixels of status, charts and tiny faces."
    },
    {
      id: "sonar",
      name: "Ultrasonic ranger",
      glyph: "SON",
      kind: "sonar",
      tier: "premium",
      pin: "D9/10",
      blurb: "Distance by echo timing. Ping, listen, calculate."
    },
    {
      id: "buzzer",
      name: "Piezo buzzer",
      glyph: "BZ",
      kind: "buzzer",
      tier: "premium",
      pin: "D8",
      blurb: "Tones, alarms, and approximations of music."
    },
    {
      id: "rgb",
      name: "RGB LED",
      glyph: "RGB",
      kind: "rgb",
      tier: "premium",
      pin: "D3/5/6",
      blurb: "Three channels, full colour, one mix."
    },
    {
      id: "motor",
      name: "DC motor",
      glyph: "MTR",
      kind: "motor",
      tier: "premium",
      pin: "D5",
      blurb: "Spin with an H-bridge driver. Mind the current."
    }
  ];

  const dailyBug = {
    id: "daily-2026-12-08",
    label: "08 Dec / JavaScript",
    title: "Find the infinite loop",
    code: [
      "for (let i = 0; i < 3; i--) {",
      "  console.log(i);",
      "}"
    ].join("\n"),
    question: "This runs. What happens?",
    options: [
      "Logs 0, 1, 2 and stops",
      "Logs 2, 1, 0 and stops",
      "Never stops; the counter walks below zero",
      "Throws a RangeError immediately"
    ],
    answer: 2,
    explain: "The guard expects i to grow toward 3, but i-- walks away from it. The condition stays true forever. Swap the decrement for i++, or make the condition i > 0."
  };

  return { languages, challenges, tracks, parts, dailyBug };
})();
