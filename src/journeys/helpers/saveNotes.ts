

const getTextarea = () =>
  document.querySelector('textarea.govuk-textarea') as HTMLTextAreaElement | null;


document.addEventListener('DOMContentLoaded', () => {
  const textarea = getTextarea();
  console.log(textarea?.value);
});


//Do a post 

