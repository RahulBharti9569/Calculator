// script.js - Scientific calculator logic (Shunting-yard + RPN eval)
// Degree mode for trig functions (like fx-991ES). Ans stores last result.

(() => {
  const display = document.getElementById('display');
  const history = document.getElementById('history');
  const buttons = document.querySelectorAll('.btn');
  let ans = 0;

  // Utility: append token to display (with small formatting)
  const append = (txt) => {
    if (display.value === '0' && txt !== '.') display.value = txt;
    else display.value += txt;
  };

  const setDisplay = (txt) => display.value = String(txt);

  const clearAll = () => { setDisplay('0'); history.textContent=''; };
  const backspace = () => {
    if (display.value.length <= 1) setDisplay('0');
    else setDisplay(display.value.slice(0,-1));
  };

  const togglePlusMinus = () => {
    const v = display.value;
    // try operate on last number: find last token of digits
    const m = v.match(/(.*?)(-?\d+(\.\d+)?)$/);
    if (!m) {
      if (v.startsWith('-')) setDisplay(v.slice(1)); else setDisplay('-' + v);
      return;
    }
    const prefix = m[1] || '';
    const num = m[2];
    if (num.startsWith('-')) setDisplay(prefix + num.slice(1));
    else setDisplay(prefix + '-' + num);
  };

  // Factorial for integer >=0
  function factorial(n){
    if (n < 0) throw 'Factorial negative';
    if (Math.floor(n) !== n) throw 'Factorial non-integer';
    let res = 1;
    for (let i=2;i<=n;i++) res *= i;
    return res;
  }

  // Tokenize expression
  function tokenize(expr){
    expr = expr.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s+/g,'');
    const tokens = [];
    const re = /\d+(\.\d+)?|[A-Za-zπe]+|\^|[()+\-*/!,]/g;
    let m;
    while ((m = re.exec(expr)) !== null) {
      tokens.push(m[0]);
    }
    return tokens;
  }

  // Shunting-yard to convert tokens to RPN
  function toRPN(tokens){
    const output = [];
    const ops = [];
    const precedence = { '+':1, '-':1, '*':2, '/':2, '^':3 };
    const rightAssoc = { '^': true };
    const isOperator = (t) => ['+','-','*','/','^'].includes(t);
    const isFunction = (t) => ['sin','cos','tan','ln','log','sqrt','fact','pi','e','ans'].includes(t);

    for (let i=0;i<tokens.length;i++){
      const t = tokens[i];
      if (t.match(/^\d+(\.\d+)?$/)) {
        output.push(t);
      } else if (t === 'π' || t.toLowerCase() === 'pi') {
        output.push(String(Math.PI));
      } else if (t.toLowerCase() === 'e') {
        output.push(String(Math.E));
      } else if (t.toLowerCase() === 'ans') {
        output.push(String(ans));
      } else if (isFunction(t.toLowerCase())) {
        ops.push(t.toLowerCase());
      } else if (isOperator(t)) {
        while (ops.length) {
          const top = ops[ops.length-1];
          if (isOperator(top) &&
              ((rightAssoc[t] ? precedence[t] < precedence[top] : precedence[t] <= precedence[top]))) {
            output.push(ops.pop());
          } else break;
        }
        ops.push(t);
      } else if (t === '(') {
        ops.push(t);
      } else if (t === ')') {
        while (ops.length && ops[ops.length-1] !== '(') output.push(ops.pop());
        if (ops.length && ops[ops.length-1] === '(') ops.pop();
        if (ops.length && isFunction(ops[ops.length-1])) output.push(ops.pop());
      } else if (t === '!') {
        // factorial postfix
        output.push('fact');
      } else {
        throw 'Unknown token: ' + t;
      }
    }
    while (ops.length) {
      const op = ops.pop();
      if (op === '(' || op === ')') throw 'Mismatched parentheses';
      output.push(op);
    }
    return output;
  }

  // Evaluate RPN
  function evalRPN(rpn){
    const stack = [];
    for (let tok of rpn){
      if (tok.match(/^\d+(\.\d+)?$/)) {
        stack.push(parseFloat(tok));
      } else if (tok === '+' || tok === '-' || tok === '*' || tok === '/' || tok === '^') {
        if (stack.length < 2) throw 'Invalid expression';
        const b = stack.pop(), a = stack.pop();
        let res;
        if (tok === '+') res = a + b;
        if (tok === '-') res = a - b;
        if (tok === '*') res = a * b;
        if (tok === '/') res = a / b;
        if (tok === '^') res = Math.pow(a, b);
        stack.push(res);
      } else {
        // functions: trig are degree-based
        const t = tok.toLowerCase();
        if (['sin','cos','tan','ln','log','sqrt','fact'].includes(t)) {
          if (stack.length < 1) throw 'Invalid function usage';
          const x = stack.pop();
          let r;
          if (t === 'sin') r = Math.sin(x * Math.PI / 180);
          if (t === 'cos') r = Math.cos(x * Math.PI / 180);
          if (t === 'tan') r = Math.tan(x * Math.PI / 180);
          if (t === 'ln') r = Math.log(x);
          if (t === 'log') r = Math.log10 ? Math.log10(x) : Math.log(x)/Math.LN10;
          if (t === 'sqrt') r = Math.sqrt(x);
          if (t === 'fact') r = factorial(x);
          stack.push(r);
        } else {
          throw 'Unknown function: ' + tok;
        }
      }
    }
    if (stack.length !== 1) throw 'Invalid expression';
    return stack[0];
  }

  // Evaluate full expression (string)
  function evaluateExpression(expr){
    if (!expr || expr.trim()==='') return 0;
    const tokens = tokenize(expr);
    const rpn = toRPN(tokens);
    const result = evalRPN(rpn);
    return result;
  }

  // Button handling
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const fn = btn.dataset.fn;
      handleInput(fn);
    });
  });

  function handleInput(key){
    try {
      if (key === 'clear') clearAll();
      else if (key === 'back') backspace();
      else if (key === 'plusminus') togglePlusMinus();
      else if (key === 'equals') {
        const expr = display.value;
        history.textContent = expr + ' =';
        const res = evaluateExpression(expr);
        // format
        const out = Number.isFinite(res) ? (Math.round((res + Number.EPSILON) * 1e12)/1e12) : res;
        setDisplay(String(out));
        ans = out;
      }
      else if (key === 'dot') append('.');
      else if (key === 'pi') append('π');
      else if (key === 'e') append('e');
      else if (key === 'ans') append('ans');
      else if (key === 'pow2') append('^2');
      else if (key === 'pow') append('^');
      else if (key === 'fact') append('!');
      else if (key === 'inv') append('(1/'); // user then must close paren or press ) — simple helper
      else if (key === 'sqrt') append('sqrt(');
      else if (key === 'sin' || key === 'cos' || key === 'tan' || key === 'ln' || key === 'log') {
        append(key + '(');
      }
      else if (key === 'plus') append('+');
      else if (key === 'minus') append('-');
      else if (key === 'multiply') append('×');
      else if (key === 'divide') append('÷');
      else if (key === '(' || key === ')') append(key);
      else if (/^\d$/.test(key)) append(key);
      else {
        // ignore unknown
      }
    } catch (err) {
      setDisplay('Error');
      console.error(err);
    }
  }

  // keyboard support (optional)
  document.addEventListener('keydown', (e) => {
    const key = e.key;
    if ((key >= '0' && key <= '9') || key === '.') handleInput(key);
    else if (key === '+') handleInput('plus');
    else if (key === '-') handleInput('minus');
    else if (key === '*') handleInput('multiply');
    else if (key === '/') handleInput('divide');
    else if (key === 'Enter') handleInput('equals');
    else if (key === 'Backspace') handleInput('back');
    else if (key === '(' || key === ')') handleInput(key);
  });

})();
