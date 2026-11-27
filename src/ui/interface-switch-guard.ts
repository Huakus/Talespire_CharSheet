/** Legacy manual editors must be explicitly saved before replacing the page. */
export function hasUnsavedFormFields(root:ParentNode):boolean{
  for(const form of root.querySelectorAll('form'))for(const field of form.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')){
    if(field instanceof HTMLSelectElement){
      const defaults=[...field.options].filter(option=>option.defaultSelected).map(option=>option.value);
      if(!defaults.length&&!field.multiple&&field.options[0])defaults.push(field.options[0].value);
      if(JSON.stringify([...field.options].filter(option=>option.selected).map(option=>option.value))!==JSON.stringify(defaults))return true;
    }else if(field instanceof HTMLInputElement&&['button','submit','reset','hidden','search'].includes(field.type))continue;
    else if(field instanceof HTMLInputElement&&['checkbox','radio'].includes(field.type)){if(field.checked!==field.defaultChecked)return true;}
    else if(field.value!==field.defaultValue)return true;
  }
  return false;
}
