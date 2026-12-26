import { useRef } from 'react';
import { Box, OutlinedInput } from '@mui/material';

export default function OtpInput({value, onChange, disabled}) {
  const inputs = useRef([]);
  const digits = value.padEnd(6, ' ').split('');
  function focus(i) {
    inputs.current[Math.max(0, Math.min(i, 5))]?.select();
  }
  function update(i, text) {
    const numbers = text.replace(/[^0-9]/g, '').slice(0, 6);
    if (!numbers && text) return;
    if (numbers.length === 6) i = 0;
    const next = [...digits];
    if (!numbers) next[i] = ' ';
    else [...numbers].forEach((digit, j) => { if (i+j < 6) next[i+j] = digit; });
    onChange(next.join('').trimEnd());
    focus(i + numbers.length);
  }
  return <Box role="group" aria-label="Six-digit verification code" dir="ltr"
    sx={{ display:'grid', gridTemplateColumns:'repeat(6,minmax(0,1fr))', gap:{xs:0.75,sm:1}, width:'100%', maxWidth:344 }}>
    {digits.map((digit,i)=><OutlinedInput key={i} required disabled={disabled} autoFocus={!i}
      inputRef={el=>{inputs.current[i]=el;}} value={digit.trim()} autoComplete={i?'off':'one-time-code'}
      inputProps={{'aria-label':'Digit '+(i+1)+' of 6',inputMode:'numeric',pattern:'[0-9]'}}
      onFocus={e=>e.target.select()} onClick={e=>e.target.select()}
      onChange={e=>update(i,e.target.value)}
      onPaste={e=>{e.preventDefault();update(i,e.clipboardData.getData('text'));}}
      onKeyDown={e=>{
        if (e.key==='Backspace' && digit===' ' && i) { e.preventDefault(); update(i-1,''); }
        if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); focus(i+(e.key==='ArrowLeft'?-1:1)); }
      }}
      sx={{borderRadius:1,'& input':{textAlign:'center',p:'9px 0',fontSize:18,fontWeight:500,fontVariantNumeric:'tabular-nums'}}}/>)}
  </Box>;
}
