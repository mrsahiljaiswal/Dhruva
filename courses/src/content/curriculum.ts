import type { Cohort, Course, Difficulty, Resource, Topic } from "@/domain";

const weekTitle = [
  "",
  "Week 1 · The language",
  "Week 2 · Repetition and functions",
  "Week 3 · Data and how to measure it",
  "Week 4 · Structure, then ship it",
] as const;

function video(slug: string, title: string, url: string, minutes: number): Resource {
  return { slug, title, url, source: "YouTube", minutes };
}

function read(slug: string, title: string, url: string, source: string, minutes = 15): Resource {
  return { slug, title, url, source, minutes };
}

function problem(slug: string, title: string, url: string, source: string, difficulty: Difficulty = "easy"): Resource {
  return { slug, title, url, source, difficulty, minutes: difficulty === "easy" ? 25 : 40 };
}

function lc(slug: string, title: string, difficulty: Difficulty = "easy") {
  return problem(slug, title, `https://leetcode.com/problems/${slug}/`, "LeetCode", difficulty);
}

function hr(slug: string, title: string, difficulty: Difficulty = "easy") {
  return problem(slug, title, `https://www.hackerrank.com/challenges/${slug}/problem`, "HackerRank", difficulty);
}

function gfg(slug: string, title: string, difficulty: Difficulty = "easy") {
  return problem(slug, title, `https://www.geeksforgeeks.org/problems/${slug}`, "GeeksforGeeks", difficulty);
}

function topic(
  week: 1 | 2 | 3 | 4,
  slug: string,
  title: string,
  summary: string,
  videos: Resource[],
  articles: Resource[],
  questions: Resource[],
): Topic {
  return { week, weekTitle: weekTitle[week], slug, title, summary, videos, articles, questions };
}

const W1 = 1;
const W2 = 2;
const W3 = 3;
const W4 = 4;

function cppTopics(): Topic[] {
  return [
    topic(
      W1,
      "getting-started",
      "Getting started, syntax, and input",
      "Write a program that prints, then one that reads a line and prints it back. The compiler is the teacher.",
      [
        video(
          "intro-cpp",
          "Introduction to C++ — Apna College, lecture 1",
          "https://www.youtube.com/watch?v=z9bZufPHFLU",
          45,
        ),
      ],
      [
        read("cpp-intro", "C++ programming introduction", "https://www.geeksforgeeks.org/cpp/c-plus-plus/", "GeeksforGeeks"),
        read("cpp-hello", "Your first C++ program", "https://www.programiz.com/cpp-programming/hello-world", "Programiz", 10),
      ],
      [
        hr("cpp-hello-world", 'Say "Hello, World!" with C++'),
        hr("cpp-input-and-output", "Input and Output"),
        gfg("start-coding-1/1", "Start Coding"),
        lc("to-lower-case", "To Lower Case"),
        hr("c-tutorial-basic-data-types", "Basic Data Types"),
      ],
    ),
    topic(
      W1,
      "variables-and-operators",
      "Variables, data types, and operators",
      "ints, doubles, chars, and the arithmetic you will use in every later problem. Watch integer division.",
      [
        video(
          "cpp-variables",
          "C++ tutorial for beginners — variables, types, and numbers (freeCodeCamp)",
          "https://www.youtube.com/watch?v=vLnPwxZdW4Y",
          40,
        ),
      ],
      [
        read("cpp-types", "C++ data types", "https://www.geeksforgeeks.org/cpp/cpp-data-types/", "GeeksforGeeks"),
        read("cpp-operators", "Operators in C++", "https://www.programiz.com/cpp-programming/operators", "Programiz"),
      ],
      [
        gfg("data-types/1", "Data Types"),
        gfg("arithmetic-operators/1", "Arithmetic Operators"),
        lc("subtract-the-product-and-sum-of-digits-of-an-integer", "Subtract the Product and Sum of Digits"),
        lc("add-two-integers", "Add Two Integers"),
        gfg("swap-the-numbers/1", "Swap Two Numbers"),
      ],
    ),
    topic(
      W1,
      "conditionals",
      "Conditionals",
      "if, else, and switch. Draw the branches on paper before you code the third problem.",
      [
        video(
          "cpp-decisions",
          "C++ basics in one shot — decisions included (Striver)",
          "https://www.youtube.com/watch?v=EAR7De6Goz4",
          40,
        ),
      ],
      [
        read("cpp-if", "Decision making in C++", "https://www.geeksforgeeks.org/cpp/decision-making-in-cpp/", "GeeksforGeeks"),
        read("cpp-if-programiz", "C++ if, else, and else if", "https://www.programiz.com/cpp-programming/if-else", "Programiz", 12),
      ],
      [
        hr("c-tutorial-conditional-if-else", "Conditional Statements"),
        gfg("decision-making/1", "Decision Making"),
        lc("fizz-buzz", "Fizz Buzz"),
        hr("solve-me-first", "Solve Me First"),
        lc("check-if-the-sentence-is-pangram", "Check if the Sentence Is Pangram"),
      ],
    ),
    topic(
      W1,
      "loops",
      "Loops",
      "for, while, and do-while. Trace the counter on a five-row test before you submit.",
      [video("cpp-loops-video", "C++ loops, from the freeCodeCamp beginner course", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=5400", 30)],
      [
        read("cpp-loops", "Loops in C++", "https://www.geeksforgeeks.org/cpp/cpp-loops/", "GeeksforGeeks"),
        read("cpp-for", "C++ for loop", "https://www.programiz.com/cpp-programming/for-loop", "Programiz", 12),
      ],
      [
        hr("c-tutorial-for-loop", "For Loop"),
        gfg("multiplication-table/1", "Multiplication Table"),
        lc("palindrome-number", "Palindrome Number"),
        gfg("java-loops-set-11726/1", "For Loop Practice"),
        lc("count-odd-numbers-in-an-interval-range", "Count Odd Numbers in an Interval"),
      ],
    ),
    topic(
      W2,
      "patterns",
      "Patterns and nested loops",
      "Stars and numbers. The outer loop is the row. The inner loop is what you print on that row.",
      [video("cpp-patterns-video", "Nested loops inside the freeCodeCamp C++ course", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=7200", 25)],
      [
        read("cpp-patterns", "Pyramid patterns in C++", "https://www.geeksforgeeks.org/cpp/cpp-pattern-programs/", "GeeksforGeeks"),
        read(
          "pattern-sheet",
          "Must-do pattern problems before DSA",
          "https://takeuforward.org/strivers-a2z-dsa-course/must-do-pattern-problems-before-starting-dsa/",
          "Striver",
          20,
        ),
      ],
      [
        gfg("right-angle-triangle-1605685807/1", "Solid Right Angle Triangle"),
        gfg("inverted-right-angletriangle-1605691171--104349/1", "Inverted Right Angle Triangle"),
        hr("staircase", "Staircase"),
        lc("excel-sheet-column-number", "Excel Sheet Column Number"),
        hr("plus-minus", "Plus Minus"),
      ],
    ),
    topic(
      W2,
      "functions",
      "Functions",
      "Name a job, pass inputs, return one result. Stop copying the same five lines.",
      [video("cpp-functions-video", "Functions in the freeCodeCamp C++ course", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=4500", 25)],
      [
        read("cpp-functions", "Functions in C++", "https://www.geeksforgeeks.org/cpp/functions-in-cpp/", "GeeksforGeeks"),
        read("cpp-functions-p", "C++ functions", "https://www.programiz.com/cpp-programming/function", "Programiz"),
      ],
      [
        hr("c-tutorial-functions", "Functions"),
        gfg("pass-by-reference-and-value/1", "Pass by Reference and Value"),
        lc("number-of-steps-to-reduce-a-number-to-zero", "Number of Steps to Reduce a Number to Zero"),
        gfg("factorial5716/1", "Factorial"),
        lc("smallest-even-multiple", "Smallest Even Multiple"),
      ],
    ),
    topic(
      W2,
      "recursion",
      "Recursion",
      "A function that calls itself needs a base case and a smaller problem. Draw the call stack for n = 4.",
      [video("cpp-recursion-video", "Recursion by building an exponent function (freeCodeCamp C++)", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=6800", 20)],
      [
        read("cpp-recursion", "Recursion in C++", "https://www.geeksforgeeks.org/cpp/recursion-in-cpp/", "GeeksforGeeks"),
        read("cpp-recursion-p", "C++ recursion", "https://www.programiz.com/cpp-programming/recursion", "Programiz"),
      ],
      [
        lc("fibonacci-number", "Fibonacci Number"),
        gfg("print-1-to-n-without-using-loops3621/1", "1 to n Without a Loop"),
        lc("power-of-two", "Power of Two"),
        lc("climbing-stairs", "Climbing Stairs"),
        gfg("nth-fibonacci-number1335/1", "Nth Fibonacci Number"),
      ],
    ),
    topic(
      W2,
      "arrays",
      "Arrays",
      "A row of values, indexed from 0. Walk the row with a loop. Do not read past the last index.",
      [video("cpp-arrays-video", "Arrays in the freeCodeCamp C++ course", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=3900", 25)],
      [
        read("cpp-arrays", "Arrays in C++", "https://www.geeksforgeeks.org/cpp/arrays-in-cpp/", "GeeksforGeeks"),
        read("cpp-arrays-p", "C++ arrays", "https://www.programiz.com/cpp-programming/arrays", "Programiz"),
      ],
      [
        hr("arrays-introduction", "Arrays Introduction"),
        lc("running-sum-of-1d-array", "Running Sum of 1d Array"),
        lc("concatenation-of-array", "Concatenation of Array"),
        gfg("sum-all-array-elements/1", "Sum of Array"),
        gfg("search-an-element-in-an-array-1587115621/1", "Search an Element in an Array"),
      ],
    ),
    topic(
      W3,
      "strings",
      "Strings",
      "Text is a sequence. Reverse it, compare it, and count characters without going off the end.",
      [video("cpp-strings-video", "Working with strings (freeCodeCamp C++)", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=2400", 20)],
      [
        read("cpp-strings", "C++ strings", "https://www.geeksforgeeks.org/cpp/stdstring-class-in-c/", "GeeksforGeeks"),
        read("cpp-strings-p", "C++ strings", "https://www.programiz.com/cpp-programming/strings", "Programiz"),
      ],
      [
        hr("c-tutorial-strings", "Strings"),
        lc("reverse-string", "Reverse String"),
        lc("valid-palindrome", "Valid Palindrome"),
        gfg("reverse-a-string/1", "Reverse a String"),
        gfg("palindrome-string0817/1", "Palindrome String"),
      ],
    ),
    topic(
      W3,
      "complexity",
      "Time and space complexity",
      "Before a new algorithm, say how many steps it takes as the input grows. Big-O is that sentence.",
      [
        video(
          "big-o",
          "Introduction to Big O notation and time complexity (CS Dojo)",
          "https://www.youtube.com/watch?v=D6xkbGLQesk",
          25,
        ),
      ],
      [
        read("complexity-gfg", "Time and space complexity", "https://www.geeksforgeeks.org/dsa/time-complexity-and-space-complexity/", "GeeksforGeeks", 20),
        read("complexity-p", "Asymptotic notations", "https://www.programiz.com/dsa/asymptotic-notations", "Programiz", 15),
      ],
      [
        lc("two-sum", "Two Sum"),
        lc("contains-duplicate", "Contains Duplicate"),
        lc("maximum-subarray", "Maximum Subarray", "medium"),
        lc("best-time-to-buy-and-sell-stock", "Best Time to Buy and Sell Stock"),
        lc("majority-element", "Majority Element"),
      ],
    ),
    topic(
      W3,
      "searching-and-sorting",
      "Searching and sorting",
      "Linear search, then binary search on a sorted row. Use the library sort once you can explain it.",
      [video("cpp-search-video", "Sorting with the standard library, then binary search", "https://www.youtube.com/watch?v=vLnPwxZdW4Y", 20)],
      [
        read("binary-search", "Binary search", "https://www.geeksforgeeks.org/dsa/binary-search/", "GeeksforGeeks", 18),
        read("sorting", "Sorting algorithms", "https://www.geeksforgeeks.org/dsa/sorting-algorithms/", "GeeksforGeeks", 20),
      ],
      [
        lc("binary-search", "Binary Search"),
        lc("search-insert-position", "Search Insert Position"),
        lc("squares-of-a-sorted-array", "Squares of a Sorted Array"),
        hr("vector-sort", "Vector-Sort"),
        gfg("binary-search-1587115620/1", "Binary Search"),
      ],
    ),
    topic(
      W3,
      "collections",
      "Vectors, maps, and the STL",
      "vector when the size changes. map when you need to count. This is the toolbox for the rest of the month.",
      [video("cpp-stl-video", "C++ vectors and maps, from the STL practice set", "https://www.youtube.com/watch?v=EAR7De6Goz4", 30)],
      [
        read("cpp-stl", "The C++ standard template library", "https://www.geeksforgeeks.org/cpp/the-c-standard-template-library-stl/", "GeeksforGeeks", 20),
        read("cpp-map", "Map in C++ STL", "https://www.geeksforgeeks.org/cpp/map-associative-containers-the-c-standard-template-library-stl/", "GeeksforGeeks"),
      ],
      [
        hr("cpp-maps", "Maps-STL"),
        gfg("c-stl-set-1-vector/1", "C++ Vector Operations"),
        gfg("c-stl-set-3-map/1", "C++ STL Map"),
        lc("valid-anagram", "Valid Anagram"),
        lc("ransom-note", "Ransom Note"),
      ],
    ),
    topic(
      W4,
      "pointers",
      "Pointers and references",
      "A pointer holds an address. A reference is another name for the same object. Draw the boxes.",
      [video("cpp-pointers-video", "Pointers (freeCodeCamp C++)", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=9000", 25)],
      [
        read("cpp-pointers", "Pointers and references in C++", "https://www.geeksforgeeks.org/cpp/pointers-and-references-in-c/", "GeeksforGeeks", 20),
        read("cpp-pointers-p", "C++ pointers", "https://www.programiz.com/cpp-programming/pointers", "Programiz"),
      ],
      [
        hr("c-tutorial-pointer", "Pointer"),
        gfg("magic-in-cpp--120640/1", "Swap Using Pointers"),
        lc("move-zeroes", "Move Zeroes"),
        lc("plus-one", "Plus One"),
        lc("remove-duplicates-from-sorted-array", "Remove Duplicates from Sorted Array"),
      ],
    ),
    topic(
      W4,
      "objects",
      "Classes and objects",
      "A class is a type you invent. An object is one value of that type. Keep data and the functions that use it together.",
      [video("cpp-oop-video", "Classes and objects (freeCodeCamp C++)", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=10200", 30)],
      [
        read("cpp-oop", "Object-oriented programming in C++", "https://www.geeksforgeeks.org/cpp/object-oriented-programming-in-cpp/", "GeeksforGeeks", 20),
        read("cpp-class", "C++ classes and objects", "https://www.programiz.com/cpp-programming/object-class", "Programiz"),
      ],
      [
        hr("classes-objects", "Classes and Objects"),
        lc("design-parking-system", "Design Parking System"),
        gfg("c-multi-level-inheritance/1", "Multilevel Inheritance"),
        hr("abstract-classes-polymorphism", "Abstract Classes"),
        hr("box-it", "Box It!"),
      ],
    ),
    topic(
      W4,
      "debugging",
      "Debugging and reading code",
      "When it fails, read the error, then the failing line, then the values. Guessing is slower.",
      [video("cpp-debug-video", "Build a small program and fix it (freeCodeCamp C++ calculator)", "https://www.youtube.com/watch?v=vLnPwxZdW4Y&t=3000", 20)],
      [
        read("debugging", "What debugging is", "https://www.geeksforgeeks.org/software-engineering/debugging-software-engineering/", "GeeksforGeeks"),
        read("dry-run", "How to dry-run a program", "https://www.geeksforgeeks.org/cpp/how-to-debug-a-c-program/", "GeeksforGeeks", 12),
      ],
      [
        lc("valid-parentheses", "Valid Parentheses"),
        lc("length-of-last-word", "Length of Last Word"),
        lc("roman-to-integer", "Roman to Integer"),
        lc("merge-sorted-array", "Merge Sorted Array"),
        hr("simple-array-sum", "Simple Array Sum"),
      ],
    ),
    topic(
      W4,
      "git-and-project",
      "Git, GitHub, and a small project",
      "Put the month's work in a repository. Then build a number-guessing game from scratch, with no tutorial open.",
      [
        video(
          "git-course",
          "Git and GitHub for beginners (freeCodeCamp)",
          "https://www.youtube.com/watch?v=RGOj5yH7evk",
          68,
        ),
      ],
      [
        read("github-start", "GitHub get started", "https://docs.github.com/en/get-started", "GitHub", 20),
        read("git-gfg", "Introduction to Git", "https://www.geeksforgeeks.org/git/introduction-to-git/", "GeeksforGeeks"),
      ],
      [
        lc("guess-number-higher-or-lower", "Guess Number Higher or Lower"),
        lc("add-binary", "Add Binary"),
        lc("single-number", "Single Number"),
        lc("missing-number", "Missing Number"),
        hr("a-very-big-sum", "A Very Big Sum"),
      ],
    ),
  ];
}

function javaTopics(): Topic[] {
  return [
    topic(
      W1,
      "getting-started",
      "Getting started and basic syntax",
      "A class, a main method, and System.out. Then read a line with Scanner.",
      [
        video(
          "intro-java",
          "Java tutorial for beginners (Apna College)",
          "https://www.youtube.com/watch?v=UmnCZ7-9yDY",
          120,
        ),
      ],
      [
        read("java-intro", "Java programming basics", "https://www.geeksforgeeks.org/java/java-programming-basics/", "GeeksforGeeks"),
        read("java-hello", "Your first Java program", "https://www.programiz.com/java-programming/hello-world", "Programiz", 10),
      ],
      [
        hr("welcome-to-java", "Welcome to Java"),
        hr("java-stdin-and-stdout-1", "Java Stdin and Stdout I"),
        gfg("start-coding-1/1", "Start Coding"),
        hr("java-output-formatting", "Java Output Formatting"),
        hr("java-end-of-file", "Java End-of-file"),
      ],
    ),
    topic(
      W1,
      "variables-and-operators",
      "Variables, data types, and operators",
      "Java is strict about types. int divided by int drops the fraction. Say the type out loud.",
      [
        video(
          "java-types-video",
          "Java for beginners — variables and types (Programming with Mosh)",
          "https://www.youtube.com/watch?v=eIrMbAQSU34",
          45,
        ),
      ],
      [
        read("java-types", "Java data types", "https://www.geeksforgeeks.org/java/data-types-in-java/", "GeeksforGeeks"),
        read("java-ops", "Operators in Java", "https://www.programiz.com/java-programming/operators", "Programiz"),
      ],
      [
        hr("java-datatypes", "Java Datatypes"),
        hr("java-stdin-stdout", "Java Stdin and Stdout II"),
        gfg("arithmetic-operators/1", "Arithmetic Operators"),
        lc("subtract-the-product-and-sum-of-digits-of-an-integer", "Subtract the Product and Sum of Digits"),
        gfg("swap-the-numbers/1", "Swap Two Numbers"),
      ],
    ),
    topic(
      W1,
      "conditionals",
      "Conditionals",
      "if, else, and switch. The braces are not optional while you are learning.",
      [video("java-if-video", "Decisions in the Apna College Java course", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 30)],
      [
        read("java-if", "Decision making in Java", "https://www.geeksforgeeks.org/java/decision-making-javaif-else-switch-break-continue-jump/", "GeeksforGeeks"),
        read("java-if-p", "Java if, else, and else if", "https://www.programiz.com/java-programming/if-else-statement", "Programiz"),
      ],
      [
        hr("java-if-else", "Java If-Else"),
        gfg("decision-making/1", "Decision Making"),
        lc("fizz-buzz", "Fizz Buzz"),
        hr("solve-me-first", "Solve Me First"),
        lc("check-if-the-sentence-is-pangram", "Check if the Sentence Is Pangram"),
      ],
    ),
    topic(
      W1,
      "loops",
      "Loops",
      "for, while, and do-while. Print a multiplication table before you touch a harder loop.",
      [video("java-loops-video", "Loops in the Mosh Java course", "https://www.youtube.com/watch?v=eIrMbAQSU34", 30)],
      [
        read("java-loops", "Loops in Java", "https://www.geeksforgeeks.org/java/loops-in-java/", "GeeksforGeeks"),
        read("java-for", "Java for loop", "https://www.programiz.com/java-programming/for-loop", "Programiz"),
      ],
      [
        hr("java-loops-i", "Java Loops I"),
        hr("java-loops-ii", "Java Loops II"),
        gfg("multiplication-table/1", "Multiplication Table"),
        lc("palindrome-number", "Palindrome Number"),
        gfg("java-loops-set-11726/1", "For Loop Practice"),
      ],
    ),
    topic(
      W2,
      "patterns",
      "Patterns and nested loops",
      "One loop for the row, one loop for the columns. Print the row, then a newline.",
      [video("java-patterns-video", "Nested loops in the Apna College Java course", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 25)],
      [
        read("java-patterns", "Pattern programs in Java", "https://www.geeksforgeeks.org/java/programs-printing-pyramid-patterns-java/", "GeeksforGeeks"),
        read(
          "pattern-sheet",
          "Must-do pattern problems before DSA",
          "https://takeuforward.org/strivers-a2z-dsa-course/must-do-pattern-problems-before-starting-dsa/",
          "Striver",
          20,
        ),
      ],
      [
        gfg("right-angle-triangle-1605685807/1", "Solid Right Angle Triangle"),
        gfg("inverted-right-angletriangle-1605691171--104349/1", "Inverted Right Angle Triangle"),
        hr("staircase", "Staircase"),
        lc("excel-sheet-column-number", "Excel Sheet Column Number"),
        hr("plus-minus", "Plus Minus"),
      ],
    ),
    topic(
      W2,
      "functions",
      "Methods",
      "In Java a function is a method. Pass arguments, return a value, and keep main thin.",
      [video("java-methods-video", "Methods in the Mosh Java course", "https://www.youtube.com/watch?v=eIrMbAQSU34", 25)],
      [
        read("java-methods", "Methods in Java", "https://www.geeksforgeeks.org/java/methods-in-java/", "GeeksforGeeks"),
        read("java-methods-p", "Java methods", "https://www.programiz.com/java-programming/methods", "Programiz"),
      ],
      [
        hr("java-method-overriding", "Java Method Overriding"),
        lc("number-of-steps-to-reduce-a-number-to-zero", "Number of Steps to Reduce a Number to Zero"),
        gfg("factorial5716/1", "Factorial"),
        lc("smallest-even-multiple", "Smallest Even Multiple"),
        hr("java-static-initializer-block", "Java Static Initializer Block"),
      ],
    ),
    topic(
      W2,
      "recursion",
      "Recursion",
      "Same rules as any language: a base case, and a call on a smaller input. Trace Fibonacci for n = 5.",
      [video("java-recursion-video", "Recursion in Java", "https://www.youtube.com/watch?v=eIrMbAQSU34", 20)],
      [
        read("java-recursion", "Recursion in Java", "https://www.geeksforgeeks.org/java/recursion-in-java/", "GeeksforGeeks"),
        read("java-recursion-p", "Java recursion", "https://www.programiz.com/java-programming/recursion", "Programiz"),
      ],
      [
        lc("fibonacci-number", "Fibonacci Number"),
        gfg("print-1-to-n-without-using-loops3621/1", "1 to n Without a Loop"),
        lc("power-of-two", "Power of Two"),
        lc("climbing-stairs", "Climbing Stairs"),
        gfg("nth-fibonacci-number1335/1", "Nth Fibonacci Number"),
      ],
    ),
    topic(
      W2,
      "arrays",
      "Arrays",
      "A fixed row of one type. length is a field, not a method. Index 0 is the first element.",
      [video("java-arrays-video", "Arrays in the Apna College Java course", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 30)],
      [
        read("java-arrays", "Arrays in Java", "https://www.geeksforgeeks.org/java/arrays-in-java/", "GeeksforGeeks"),
        read("java-arrays-p", "Java arrays", "https://www.programiz.com/java-programming/arrays", "Programiz"),
      ],
      [
        hr("java-1d-array-introduction", "Java 1D Array"),
        lc("running-sum-of-1d-array", "Running Sum of 1d Array"),
        lc("concatenation-of-array", "Concatenation of Array"),
        gfg("sum-all-array-elements/1", "Sum of Array"),
        gfg("search-an-element-in-an-array-1587115621/1", "Search an Element in an Array"),
      ],
    ),
    topic(
      W3,
      "strings",
      "Strings",
      "String is a class. You do not change a string in place. equals compares text. == compares references.",
      [video("java-strings-video", "Strings in the Mosh Java course", "https://www.youtube.com/watch?v=eIrMbAQSU34", 25)],
      [
        read("java-strings", "Strings in Java", "https://www.geeksforgeeks.org/java/strings-in-java/", "GeeksforGeeks"),
        read("java-strings-p", "Java strings", "https://www.programiz.com/java-programming/string", "Programiz"),
      ],
      [
        hr("java-strings-introduction", "Java Strings Introduction"),
        hr("java-string-reverse", "Java String Reverse"),
        lc("reverse-string", "Reverse String"),
        lc("valid-palindrome", "Valid Palindrome"),
        gfg("palindrome-string0817/1", "Palindrome String"),
      ],
    ),
    topic(
      W3,
      "complexity",
      "Time and space complexity",
      "Count loops, not lines. A nested loop over the same array is usually quadratic.",
      [
        video(
          "big-o",
          "Introduction to Big O notation and time complexity (CS Dojo)",
          "https://www.youtube.com/watch?v=D6xkbGLQesk",
          25,
        ),
      ],
      [
        read("complexity-gfg", "Time and space complexity", "https://www.geeksforgeeks.org/dsa/time-complexity-and-space-complexity/", "GeeksforGeeks", 20),
        read("complexity-p", "Asymptotic notations", "https://www.programiz.com/dsa/asymptotic-notations", "Programiz"),
      ],
      [
        lc("two-sum", "Two Sum"),
        lc("contains-duplicate", "Contains Duplicate"),
        lc("maximum-subarray", "Maximum Subarray", "medium"),
        lc("best-time-to-buy-and-sell-stock", "Best Time to Buy and Sell Stock"),
        lc("richest-customer-wealth", "Richest Customer Wealth"),
      ],
    ),
    topic(
      W3,
      "searching-and-sorting",
      "Searching and sorting",
      "Scan once. Then binary search a sorted array by cutting the range in half.",
      [video("java-search-video", "Searching and sorting in the Apna College Java course", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 25)],
      [
        read("binary-search", "Binary search", "https://www.geeksforgeeks.org/dsa/binary-search/", "GeeksforGeeks", 18),
        read("sorting", "Sorting algorithms", "https://www.geeksforgeeks.org/dsa/sorting-algorithms/", "GeeksforGeeks", 20),
      ],
      [
        lc("binary-search", "Binary Search"),
        lc("search-insert-position", "Search Insert Position"),
        lc("squares-of-a-sorted-array", "Squares of a Sorted Array"),
        hr("java-sort", "Java Sort"),
        gfg("binary-search-1587115620/1", "Binary Search"),
      ],
    ),
    topic(
      W3,
      "collections",
      "ArrayList and HashMap",
      "ArrayList grows. HashMap counts and looks up by key. These two replace most hand-rolled storage this month.",
      [video("java-collections-video", "Collections in the Apna College Java course", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 30)],
      [
        read("java-arraylist", "ArrayList in Java", "https://www.geeksforgeeks.org/java/arraylist-in-java/", "GeeksforGeeks"),
        read("java-hashmap", "HashMap in Java", "https://www.programiz.com/java-programming/hashmap", "Programiz"),
      ],
      [
        hr("java-arraylist", "Java Arraylist"),
        hr("java-map", "Java Map"),
        gfg("java-collection-set-3-hashmap/1", "HashMap Operations"),
        lc("majority-element", "Majority Element"),
        lc("ransom-note", "Ransom Note"),
      ],
    ),
    topic(
      W4,
      "objects",
      "Classes and objects",
      "Fields hold state. Methods change or report it. Construct an object instead of passing five loose variables.",
      [video("java-oop-video", "Classes and objects (Programming with Mosh)", "https://www.youtube.com/watch?v=eIrMbAQSU34", 35)],
      [
        read("java-oop", "Classes and objects in Java", "https://www.geeksforgeeks.org/java/classes-objects-java/", "GeeksforGeeks", 20),
        read("java-class", "Java class and objects", "https://www.programiz.com/java-programming/class-objects", "Programiz"),
      ],
      [
        hr("java-inheritance-1", "Java Inheritance I"),
        hr("java-abstract-class", "Java Abstract Class"),
        lc("design-parking-system", "Design Parking System"),
        hr("java-interface", "Java Interface"),
        gfg("java-abstract-keyword/1", "Abstraction"),
      ],
    ),
    topic(
      W4,
      "debugging",
      "Debugging and reading code",
      "Read the exception from the top. The first line that names your file is the one to open.",
      [video("java-debug-video", "Reading Java programs in the beginner course", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 20)],
      [
        read("java-errors", "Exceptions in Java", "https://www.geeksforgeeks.org/java/exceptions-in-java/", "GeeksforGeeks"),
        read("debugging", "What debugging is", "https://www.geeksforgeeks.org/software-engineering/debugging-software-engineering/", "GeeksforGeeks"),
      ],
      [
        hr("java-exception-handling-try-catch", "Java Exception Handling"),
        lc("valid-parentheses", "Valid Parentheses"),
        lc("plus-one", "Plus One"),
        lc("move-zeroes", "Move Zeroes"),
        lc("length-of-last-word", "Length of Last Word"),
      ],
    ),
    topic(
      W4,
      "git-and-project",
      "Git, GitHub, and a small project",
      "Commit the programs from this month. Then write a number-guessing game with a class of your own.",
      [
        video(
          "git-course",
          "Git and GitHub for beginners (freeCodeCamp)",
          "https://www.youtube.com/watch?v=RGOj5yH7evk",
          68,
        ),
      ],
      [
        read("github-start", "GitHub get started", "https://docs.github.com/en/get-started", "GitHub", 20),
        read("git-gfg", "Introduction to Git", "https://www.geeksforgeeks.org/git/introduction-to-git/", "GeeksforGeeks"),
      ],
      [
        lc("guess-number-higher-or-lower", "Guess Number Higher or Lower"),
        lc("add-binary", "Add Binary"),
        lc("single-number", "Single Number"),
        lc("missing-number", "Missing Number"),
        hr("a-very-big-sum", "A Very Big Sum"),
      ],
    ),
  ];
}

function pythonTopics(): Topic[] {
  return [
    topic(
      W1,
      "getting-started",
      "Getting started and input",
      "print, input, and indentation. The spaces are the syntax.",
      [
        video(
          "intro-python",
          "Python for beginners in one hour (Programming with Mosh)",
          "https://www.youtube.com/watch?v=_uQrJ0TkZlc",
          60,
        ),
      ],
      [
        read("py-intro", "Python programming language", "https://www.geeksforgeeks.org/python/python-programming-language-tutorial/", "GeeksforGeeks"),
        read("py-hello", "Your first Python program", "https://www.programiz.com/python-programming/first-program", "Programiz", 10),
      ],
      [
        hr("py-hello-world", 'Say "Hello, World!" with Python'),
        hr("py-if-else", "Python If-Else"),
        gfg("start-coding-1/1", "Start Coding"),
        hr("python-print", "Print Function"),
        hr("python-division", "Python Division"),
      ],
    ),
    topic(
      W1,
      "variables-and-operators",
      "Variables, types, and operators",
      "Names point at values. int, float, str, and bool. / and // are different.",
      [
        video(
          "python-full",
          "Python tutorial — full course for beginners (freeCodeCamp)",
          "https://www.youtube.com/watch?v=rfscVS0vtbw",
          45,
        ),
      ],
      [
        read("py-types", "Python data types", "https://www.geeksforgeeks.org/python/python-data-types/", "GeeksforGeeks"),
        read("py-ops", "Python operators", "https://www.programiz.com/python-programming/operators", "Programiz"),
      ],
      [
        hr("python-arithmetic-operators", "Arithmetic Operators"),
        gfg("data-types/1", "Data Types"),
        lc("subtract-the-product-and-sum-of-digits-of-an-integer", "Subtract the Product and Sum of Digits"),
        lc("add-two-integers", "Add Two Integers"),
        gfg("arithmetic-operators/1", "Arithmetic Operators"),
      ],
    ),
    topic(
      W1,
      "conditionals",
      "Conditionals",
      "if, elif, else. The colon and the indent are the braces.",
      [video("python-if-video", "Conditionals in the Mosh Python course", "https://www.youtube.com/watch?v=_uQrJ0TkZlc", 20)],
      [
        read("py-if", "Python if else", "https://www.geeksforgeeks.org/python/python-if-else/", "GeeksforGeeks"),
        read("py-if-p", "Python if, elif, and else", "https://www.programiz.com/python-programming/if-elif-else", "Programiz"),
      ],
      [
        hr("py-if-else", "Python If-Else"),
        gfg("decision-making/1", "Decision Making"),
        lc("fizz-buzz", "Fizz Buzz"),
        hr("write-a-function", "Write a Function"),
        lc("check-if-the-sentence-is-pangram", "Check if the Sentence Is Pangram"),
      ],
    ),
    topic(
      W1,
      "loops",
      "Loops",
      "for walks a sequence. while repeats until a condition fails. range(n) stops before n.",
      [video("python-loops-video", "Loops in the freeCodeCamp Python course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 30)],
      [
        read("py-loops", "Loops in Python", "https://www.geeksforgeeks.org/python/loops-in-python/", "GeeksforGeeks"),
        read("py-for", "Python for loop", "https://www.programiz.com/python-programming/for-loop", "Programiz"),
      ],
      [
        hr("python-loops", "Loops"),
        gfg("multiplication-table/1", "Multiplication Table"),
        lc("palindrome-number", "Palindrome Number"),
        lc("count-odd-numbers-in-an-interval-range", "Count Odd Numbers in an Interval"),
        gfg("java-loops-set-11726/1", "For Loop Practice"),
      ],
    ),
    topic(
      W2,
      "patterns",
      "Patterns and nested loops",
      "The outer loop chooses the row. The inner loop builds the string for that row.",
      [video("python-patterns-video", "Nested loops in the freeCodeCamp Python course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 20)],
      [
        read("py-patterns", "Pattern programs in Python", "https://www.geeksforgeeks.org/python/programs-printing-pyramid-patterns-python/", "GeeksforGeeks"),
        read(
          "pattern-sheet",
          "Must-do pattern problems before DSA",
          "https://takeuforward.org/strivers-a2z-dsa-course/must-do-pattern-problems-before-starting-dsa/",
          "Striver",
          20,
        ),
      ],
      [
        gfg("right-angle-triangle-1605685807/1", "Solid Right Angle Triangle"),
        gfg("inverted-right-angletriangle-1605691171--104349/1", "Inverted Right Angle Triangle"),
        hr("staircase", "Staircase"),
        hr("designer-door-mat", "Designer Door Mat"),
        hr("plus-minus", "Plus Minus"),
      ],
    ),
    topic(
      W2,
      "functions",
      "Functions",
      "def, parameters, and return. If you do not return, the caller gets None.",
      [video("python-functions-video", "Functions in the Mosh Python course", "https://www.youtube.com/watch?v=_uQrJ0TkZlc", 25)],
      [
        read("py-functions", "Functions in Python", "https://www.geeksforgeeks.org/python/python-functions/", "GeeksforGeeks"),
        read("py-functions-p", "Python functions", "https://www.programiz.com/python-programming/function", "Programiz"),
      ],
      [
        hr("python-power-mod-power", "Power - Mod Power"),
        gfg("factorial5716/1", "Factorial"),
        lc("number-of-steps-to-reduce-a-number-to-zero", "Number of Steps to Reduce a Number to Zero"),
        lc("smallest-even-multiple", "Smallest Even Multiple"),
        hr("python-mutations", "Mutations"),
      ],
    ),
    topic(
      W2,
      "recursion",
      "Recursion",
      "Call the function on a smaller input and stop at the base case. Print the stack for factorial(4).",
      [video("python-recursion-video", "Recursion in the freeCodeCamp Python course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 20)],
      [
        read("py-recursion", "Recursion in Python", "https://www.geeksforgeeks.org/python/recursion-in-python/", "GeeksforGeeks"),
        read("py-recursion-p", "Python recursion", "https://www.programiz.com/python-programming/recursion", "Programiz"),
      ],
      [
        lc("fibonacci-number", "Fibonacci Number"),
        gfg("print-1-to-n-without-using-loops3621/1", "1 to n Without a Loop"),
        lc("power-of-two", "Power of Two"),
        lc("climbing-stairs", "Climbing Stairs"),
        gfg("nth-fibonacci-number1335/1", "Nth Fibonacci Number"),
      ],
    ),
    topic(
      W2,
      "arrays",
      "Lists",
      "A list grows, shrinks, and holds the values you append. Index 0 is the first item. -1 is the last.",
      [video("python-lists-video", "Lists in the Mosh Python course", "https://www.youtube.com/watch?v=_uQrJ0TkZlc", 25)],
      [
        read("py-lists", "Lists in Python", "https://www.geeksforgeeks.org/python/python-lists/", "GeeksforGeeks"),
        read("py-lists-p", "Python lists", "https://www.programiz.com/python-programming/list", "Programiz"),
      ],
      [
        hr("python-lists", "Lists"),
        hr("find-second-maximum-number-in-a-list", "Find the Runner-Up Score"),
        lc("running-sum-of-1d-array", "Running Sum of 1d Array"),
        lc("concatenation-of-array", "Concatenation of Array"),
        gfg("sum-all-array-elements/1", "Sum of Array"),
      ],
    ),
    topic(
      W3,
      "strings",
      "Strings",
      "A string is a sequence you do not edit in place. Slices and methods build a new one.",
      [video("python-strings-video", "Strings in the freeCodeCamp Python course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 25)],
      [
        read("py-strings", "Python strings", "https://www.geeksforgeeks.org/python/python-string/", "GeeksforGeeks"),
        read("py-strings-p", "Python strings", "https://www.programiz.com/python-programming/string", "Programiz"),
      ],
      [
        hr("python-string-split-and-join", "String Split and Join"),
        hr("find-a-string", "Find a String"),
        lc("reverse-string", "Reverse String"),
        lc("valid-palindrome", "Valid Palindrome"),
        gfg("palindrome-string0817/1", "Palindrome String"),
      ],
    ),
    topic(
      W3,
      "complexity",
      "Time and space complexity",
      "A Python loop is still a loop. Nested loops over the same list get slow fast.",
      [
        video(
          "big-o",
          "Introduction to Big O notation and time complexity (CS Dojo)",
          "https://www.youtube.com/watch?v=D6xkbGLQesk",
          25,
        ),
      ],
      [
        read("complexity-gfg", "Time and space complexity", "https://www.geeksforgeeks.org/dsa/time-complexity-and-space-complexity/", "GeeksforGeeks", 20),
        read("complexity-p", "Asymptotic notations", "https://www.programiz.com/dsa/asymptotic-notations", "Programiz"),
      ],
      [
        lc("two-sum", "Two Sum"),
        lc("contains-duplicate", "Contains Duplicate"),
        lc("maximum-subarray", "Maximum Subarray", "medium"),
        lc("best-time-to-buy-and-sell-stock", "Best Time to Buy and Sell Stock"),
        lc("richest-customer-wealth", "Richest Customer Wealth"),
      ],
    ),
    topic(
      W3,
      "searching-and-sorting",
      "Searching and sorting",
      "Scan, then binary search. sorted() and list.sort() are tools, not a substitute for knowing the idea.",
      [video("python-sort-video", "Sorting and searching in the freeCodeCamp Python course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 20)],
      [
        read("binary-search", "Binary search", "https://www.geeksforgeeks.org/dsa/binary-search/", "GeeksforGeeks", 18),
        read("sorting", "Sorting algorithms", "https://www.geeksforgeeks.org/dsa/sorting-algorithms/", "GeeksforGeeks", 20),
      ],
      [
        lc("binary-search", "Binary Search"),
        lc("search-insert-position", "Search Insert Position"),
        lc("squares-of-a-sorted-array", "Squares of a Sorted Array"),
        hr("python-sort-sort", "Athlete Sort"),
        gfg("binary-search-1587115620/1", "Binary Search"),
      ],
    ),
    topic(
      W3,
      "collections",
      "Dictionaries, sets, and mutability",
      "A dict maps a key to a value. A set stores uniques. Lists and dicts can change. Strings cannot.",
      [video("python-dict-video", "Dictionaries in the Mosh Python course", "https://www.youtube.com/watch?v=_uQrJ0TkZlc", 25)],
      [
        read("py-dict", "Dictionaries in Python", "https://www.geeksforgeeks.org/python/python-dictionary/", "GeeksforGeeks"),
        read("py-dict-p", "Python dictionaries", "https://www.programiz.com/python-programming/dictionary", "Programiz"),
      ],
      [
        hr("py-introduction-to-sets", "Introduction to Sets"),
        hr("word-order", "Word Order"),
        lc("majority-element", "Majority Element"),
        lc("ransom-note", "Ransom Note"),
        lc("valid-anagram", "Valid Anagram"),
      ],
    ),
    topic(
      W4,
      "objects",
      "Classes and objects",
      "A class bundles data and behaviour. self is the object you are working on.",
      [video("python-oop-video", "Classes in the freeCodeCamp Python course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 30)],
      [
        read("py-oop", "Python classes and objects", "https://www.geeksforgeeks.org/python/python-classes-and-objects/", "GeeksforGeeks", 20),
        read("py-class", "Python class and objects", "https://www.programiz.com/python-programming/class", "Programiz"),
      ],
      [
        hr("class-1-dealing-with-complex-numbers", "Classes: Dealing with Complex Numbers"),
        lc("design-parking-system", "Design Parking System"),
        gfg("multiple-inheritence-in-python/1", "Multiple Inheritance"),
        lc("design-hashset", "Design HashSet"),
        lc("design-an-ordered-stream", "Design an Ordered Stream"),
      ],
    ),
    topic(
      W4,
      "debugging",
      "Debugging and reading code",
      "The traceback's last line is the crash. The line above it is usually the cause. Print the values, then remove the prints.",
      [video("python-debug-video", "Reading tracebacks while you learn Python", "https://www.youtube.com/watch?v=_uQrJ0TkZlc", 15)],
      [
        read("py-errors", "Python errors and exceptions", "https://www.geeksforgeeks.org/python/errors-and-exceptions-in-python/", "GeeksforGeeks"),
        read("debugging", "What debugging is", "https://www.geeksforgeeks.org/software-engineering/debugging-software-engineering/", "GeeksforGeeks"),
      ],
      [
        hr("exceptions", "Exceptions"),
        lc("valid-parentheses", "Valid Parentheses"),
        lc("plus-one", "Plus One"),
        lc("move-zeroes", "Move Zeroes"),
        lc("length-of-last-word", "Length of Last Word"),
      ],
    ),
    topic(
      W4,
      "git-and-project",
      "Git, GitHub, and a small project",
      "Save the month in Git. Then build a number-guessing game and a tiny to-do list in the terminal.",
      [
        video(
          "git-course",
          "Git and GitHub for beginners (freeCodeCamp)",
          "https://www.youtube.com/watch?v=RGOj5yH7evk",
          68,
        ),
      ],
      [
        read("github-start", "GitHub get started", "https://docs.github.com/en/get-started", "GitHub", 20),
        read("git-gfg", "Introduction to Git", "https://www.geeksforgeeks.org/git/introduction-to-git/", "GeeksforGeeks"),
      ],
      [
        lc("guess-number-higher-or-lower", "Guess Number Higher or Lower"),
        lc("add-binary", "Add Binary"),
        lc("single-number", "Single Number"),
        lc("missing-number", "Missing Number"),
        hr("a-very-big-sum", "A Very Big Sum"),
      ],
    ),
  ];
}

const mathsWeek = [
  "",
  "Week 1 · Numbers the way code sees them",
  "Week 2 · Factors, primes, and remainders",
  "Week 3 · Counting and bits",
  "Week 4 · Shapes, sums, and mixed practice",
] as const;

function mathsTopic(
  week: 1 | 2 | 3 | 4,
  slug: string,
  title: string,
  summary: string,
  videos: Resource[],
  articles: Resource[],
  questions: Resource[],
): Topic {
  return { week, weekTitle: mathsWeek[week], slug, title, summary, videos, articles, questions };
}

function mathsTopics(): Topic[] {
  return [
    mathsTopic(
      1,
      "digits",
      "Digits and place value",
      "Pull digits off a number with % 10 and // 10. That trick shows up for the rest of the month.",
      [video("digits-video", "Number basics inside a first programming course", "https://www.youtube.com/watch?v=rfscVS0vtbw", 20)],
      [
        read("digits-gfg", "Program to count digits in an integer", "https://www.geeksforgeeks.org/dsa/program-count-digits-integer-3-different-methods/", "GeeksforGeeks"),
        read("place-value", "Place value", "https://www.geeksforgeeks.org/maths/place-value/", "GeeksforGeeks", 12),
      ],
      [
        gfg("count-digits5716/1", "Count Digits"),
        gfg("reverse-digit0316/1", "Reverse Digits"),
        lc("subtract-the-product-and-sum-of-digits-of-an-integer", "Subtract the Product and Sum of Digits"),
        lc("palindrome-number", "Palindrome Number"),
        lc("add-digits", "Add Digits"),
      ],
    ),
    mathsTopic(
      1,
      "number-systems",
      "Binary, decimal, and hex",
      "Computers store bits. You will convert both ways and read a hex digit as four bits.",
      [video("binary-video", "Binary, from the freeCodeCamp algorithms course", "https://www.youtube.com/watch?v=8hly31xKli0", 30)],
      [
        read("number-systems", "Number system in maths", "https://www.geeksforgeeks.org/maths/number-system-in-maths/", "GeeksforGeeks"),
        read("binary", "Binary number system", "https://www.geeksforgeeks.org/digital-logic/binary-number-system/", "GeeksforGeeks"),
      ],
      [
        lc("add-binary", "Add Binary"),
        lc("convert-a-number-to-hexadecimal", "Convert a Number to Hexadecimal"),
        hr("java-datatypes", "Java Datatypes"),
        lc("complement-of-base-10-integer", "Complement of Base 10 Integer"),
        lc("binary-watch", "Binary Watch"),
      ],
    ),
    mathsTopic(
      2,
      "divisibility",
      "Divisibility, GCD, and LCM",
      "Euclid's algorithm is a loop. LCM follows from GCD. Do both by hand for 12 and 18 first.",
      [video("gcd-video", "Factors and multiples, then code them", "https://www.youtube.com/watch?v=8hly31xKli0", 25)],
      [
        read("gcd", "Euclidean algorithm", "https://www.geeksforgeeks.org/dsa/euclidean-algorithms-basic-and-extended/", "GeeksforGeeks", 18),
        read("lcm", "LCM and GCD", "https://www.geeksforgeeks.org/maths/lcm-greatest-common-divisor-gcd/", "GeeksforGeeks"),
      ],
      [
        gfg("lcm-and-gcd4516/1", "LCM and GCD"),
        lc("find-greatest-common-divisor-of-array", "Find Greatest Common Divisor of Array"),
        lc("number-of-common-factors", "Number of Common Factors"),
        gfg("prime-number2314/1", "Prime Number"),
        lc("count-primes", "Count Primes", "medium"),
      ],
    ),
    mathsTopic(
      2,
      "modular",
      "Remainders and modular arithmetic",
      "The remainder is the part that did not divide evenly. Many coding problems are secret remainder problems.",
      [video("mod-video", "Remainders while you learn your first language", "https://www.youtube.com/watch?v=vLnPwxZdW4Y", 15)],
      [
        read("modulo", "Modulo operator", "https://www.geeksforgeeks.org/cpp/modulo-operator-in-c-cpp/", "GeeksforGeeks"),
        read("modular-arith", "Modular arithmetic", "https://www.geeksforgeeks.org/dsa/modular-arithmetic/", "GeeksforGeeks", 18),
      ],
      [
        lc("fizz-buzz", "Fizz Buzz"),
        lc("smallest-even-multiple", "Smallest Even Multiple"),
        hr("python-division", "Python Division"),
        lc("power-of-three", "Power of Three"),
        lc("ugly-number", "Ugly Number"),
      ],
    ),
    mathsTopic(
      3,
      "counting",
      "Counting, factorials, and simple combinations",
      "n! grows fast. nCr is how you count choices. You only need the idea, plus a few small problems.",
      [video("counting-video", "Counting arguments in an algorithms course", "https://www.youtube.com/watch?v=8hly31xKli0", 25)],
      [
        read("permutation", "Permutation and combination", "https://www.geeksforgeeks.org/maths/permutation-and-combination/", "GeeksforGeeks", 20),
        read("factorial", "Factorial", "https://www.geeksforgeeks.org/maths/factorial/", "GeeksforGeeks", 10),
      ],
      [
        gfg("factorial5716/1", "Factorial"),
        lc("climbing-stairs", "Climbing Stairs"),
        lc("pascals-triangle", "Pascal's Triangle"),
        lc("pascals-triangle-ii", "Pascal's Triangle II"),
        hr("itertools-combinations", "itertools.combinations"),
      ],
    ),
    mathsTopic(
      3,
      "bits",
      "Bits and powers of two",
      "Shifting left multiplies by two. A set bit is a 1. You can count bits without converting to a string.",
      [
        video(
          "bits-video",
          "Big-O, then the cost of bit tricks (CS Dojo)",
          "https://www.youtube.com/watch?v=D6xkbGLQesk",
          20,
        ),
      ],
      [
        read("bitwise", "Bitwise operators", "https://www.geeksforgeeks.org/cpp/bitwise-operators-in-cpp/", "GeeksforGeeks"),
        read("bits-gfg", "Number of 1 bits", "https://www.geeksforgeeks.org/dsa/count-set-bits-in-an-integer/", "GeeksforGeeks"),
      ],
      [
        lc("number-of-1-bits", "Number of 1 Bits"),
        lc("counting-bits", "Counting Bits"),
        lc("power-of-two", "Power of Two"),
        lc("hamming-distance", "Hamming Distance"),
        lc("single-number", "Single Number"),
      ],
    ),
    mathsTopic(
      4,
      "coordinates",
      "Coordinates and grids",
      "Rows and columns are just two indexes. Distance, diagonals, and rectangles are arithmetic.",
      [video("grid-video", "Grids inside an algorithms course", "https://www.youtube.com/watch?v=8hly31xKli0", 20)],
      [
        read("distance", "Distance formula", "https://www.geeksforgeeks.org/maths/distance-formula/", "GeeksforGeeks"),
        read("matrix", "Matrix introduction", "https://www.geeksforgeeks.org/maths/matrices/", "GeeksforGeeks", 15),
      ],
      [
        lc("check-if-it-is-a-straight-line", "Check If It Is a Straight Line"),
        lc("matrix-diagonal-sum", "Matrix Diagonal Sum"),
        lc("richest-customer-wealth", "Richest Customer Wealth"),
        lc("reshape-the-matrix", "Reshape the Matrix"),
        hr("diagonal-difference", "Diagonal Difference"),
      ],
    ),
    mathsTopic(
      4,
      "mixed-practice",
      "Mixed maths practice",
      "One sitting, five problems, no topic label. If you stall, name the idea (digits, gcd, bits, grid) and start again.",
      [video("mixed-video", "Algorithms full course — pick one maths section and finish it", "https://www.youtube.com/watch?v=8hly31xKli0", 40)],
      [
        read("maths-for-cp", "Mathematics for competitive programming", "https://www.geeksforgeeks.org/dsa/mathematics-for-competitive-programming/", "GeeksforGeeks", 20),
        read("series", "Arithmetic progression", "https://www.geeksforgeeks.org/maths/arithmetic-progression/", "GeeksforGeeks"),
      ],
      [
        lc("fibonacci-number", "Fibonacci Number"),
        lc("sqrtx", "Sqrt(x)"),
        lc("arranging-coins", "Arranging Coins"),
        lc("missing-number", "Missing Number"),
        lc("happy-number", "Happy Number"),
      ],
    ),
  ];
}

export const languages = [
  {
    slug: "cpp",
    title: "C++",
    file: "main.cpp",
    blurb: "Fast, and the usual first language for competitive programming. You will meet pointers and the STL.",
  },
  {
    slug: "java",
    title: "Java",
    file: "Main.java",
    blurb: "Strict types and classes from the first file. A solid start if you want backend work later.",
  },
  {
    slug: "python",
    title: "Python",
    file: "main.py",
    blurb: "The shortest path to a working program. Good if you want scripting, data, or a gentle start.",
  },
] as const;

export const courses: Course[] = [
  {
    slug: "fundamentals",
    kicker: "Cohort 1",
    title: "Fundamentals of Coding",
    summary: "Four weeks. You pick one language, then every topic gives you a video, a reading, and five problems.",
    fit: "Start here. C++, Java, or Python — one of them, for the whole month.",
    file: "cohort-1.md",
    accent: "cpp",
    weeks: 4,
  },
  {
    slug: "maths",
    kicker: "Course 2",
    title: "Basic Maths used in Coding",
    summary: "Digits, remainders, primes, bits, and grids. The same ideas show up inside programming problems.",
    fit: "Take it beside Cohort 1, in whatever language you chose.",
    file: "maths.md",
    accent: "maths",
    weeks: 4,
  },
];

export const cohorts: Cohort[] = [
  {
    slug: "cpp",
    title: "C++",
    summary: "A four-week C++ path: syntax, control flow, functions, arrays, strings, complexity, the STL, pointers, and a small project.",
    fit: "Best if you want competitive programming, fast code, and the standard library.",
    file: "main.cpp",
    accent: "cpp",
    courseSlug: "fundamentals",
    video: video("recommended", "Introduction to C++ — Apna College, lecture 1", "https://www.youtube.com/watch?v=z9bZufPHFLU", 45),
    topics: cppTopics(),
  },
  {
    slug: "java",
    title: "Java",
    summary: "A four-week Java path: syntax, types, control flow, methods, arrays, strings, collections, classes, and a small project.",
    fit: "Best if you want a structured language and a route into backend work.",
    file: "Main.java",
    accent: "java",
    courseSlug: "fundamentals",
    video: video("recommended", "Java tutorial for beginners (Apna College)", "https://www.youtube.com/watch?v=UmnCZ7-9yDY", 120),
    topics: javaTopics(),
  },
  {
    slug: "python",
    title: "Python",
    summary: "A four-week Python path: syntax, types, control flow, functions, lists, strings, dicts, classes, and a small project.",
    fit: "Best if you want a fast start, or you are heading toward data and scripting.",
    file: "main.py",
    accent: "python",
    courseSlug: "fundamentals",
    video: video("recommended", "Python for beginners in one hour (Programming with Mosh)", "https://www.youtube.com/watch?v=_uQrJ0TkZlc", 60),
    topics: pythonTopics(),
  },
  {
    slug: "maths",
    title: "Basic Maths used in Coding",
    summary: "Four weeks of the maths that programming problems assume: digits, bases, factors, remainders, counting, bits, and grids.",
    fit: "Solve these in the language you picked for Cohort 1.",
    file: "maths.md",
    accent: "maths",
    courseSlug: "maths",
    video: video(
      "recommended",
      "Algorithms and data structures full course (freeCodeCamp)",
      "https://www.youtube.com/watch?v=8hly31xKli0",
      40,
    ),
    topics: mathsTopics(),
  },
];

export function isLanguageSlug(slug: string | null | undefined): slug is (typeof languages)[number]["slug"] {
  return languages.some((language) => language.slug === slug);
}
