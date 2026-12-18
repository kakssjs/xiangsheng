import type { Question } from '../../src/practice/quiz.js';

function mountTopic(panel: HTMLElement): void {
  const find = (selector: string) =>
    panel.querySelector<HTMLElement>(selector)!;
  const questions = JSON.parse(find('script').textContent!) as Question[];
  const choices = Array.from(
    panel.querySelectorAll<HTMLButtonElement>('[data-choice]'),
  );
  const feedback = find('[data-feedback]');
  const summary = find('[data-summary]');
  const score = find('[data-score]');
  let round = questions;
  let index = 0;
  let missed: Question[] = [];

  function showQuestion(moveFocus = true): void {
    const question = round[index];
    find('[data-position]').textContent = String(index + 1);
    find('[data-scene]').textContent = question.scene;
    find('[data-prompt]').textContent = question.prompt;
    choices.forEach((button, i) => {
      button.disabled = false;
      delete button.dataset.result;
      button.querySelector('[data-text]')!.textContent = question.choices[i];
      button.querySelector<HTMLElement>('[data-right]')!.hidden = true;
      button.querySelector<HTMLElement>('[data-wrong]')!.hidden = true;
    });
    feedback.hidden = true;
    find('[data-more]').hidden = index === round.length - 1;
    find('[data-finish]').hidden = index !== round.length - 1;
    if (moveFocus) {
      find('[data-cue]').focus({ preventScroll: true });
      find('[data-round]').scrollIntoView({ block: 'nearest' });
    }
  }

  function start(batch: Question[], moveFocus = true): void {
    round = batch;
    index = 0;
    missed = [];
    score.textContent = '0';
    summary.hidden = true;
    find('[data-round]').hidden = false;
    find('[data-review]').hidden = batch === questions;
    find('[data-total]').textContent = String(batch.length);
    showQuestion(moveFocus);
  }

  choices.forEach((button, selected) => {
    button.addEventListener('click', () => {
      const question = round[index];
      const right = choices[question.answer];
      const hit = selected === question.answer;
      for (const option of choices) option.disabled = true;
      right.dataset.result = 'right';
      right.querySelector<HTMLElement>('[data-right]')!.hidden = false;
      if (!hit) {
        missed.push(question);
        button.dataset.result = 'wrong';
        button.querySelector<HTMLElement>('[data-wrong]')!.hidden = false;
        find('[data-answer]').textContent = question.choices[question.answer];
      }
      score.textContent = String(index + 1 - missed.length);
      find('[data-explanation]').textContent = question.explanation;
      find('[data-hit]').hidden = !hit;
      find('[data-miss]').hidden = hit;
      feedback.hidden = false;
      find('[data-note]').focus({ preventScroll: true });
      feedback.scrollIntoView({ block: 'nearest' });
    });
  });

  find('[data-next]').addEventListener('click', () => {
    index++;
    if (index < round.length) {
      showQuestion();
      return;
    }
    find('[data-round]').hidden = true;
    summary.hidden = false;
    find('[data-tally]').textContent = String(round.length - missed.length);
    find('[data-round-size]').textContent = String(round.length);
    find('[data-perfect]').hidden = missed.length !== 0;
    find('[data-missed]').textContent = String(missed.length);
    find('[data-retry]').hidden = missed.length === 0;
    find('[data-summary] h2').focus();
  });
  find('[data-retry]').addEventListener('click', () => start(missed));
  find('[data-restart]').addEventListener('click', () => start(questions));
  start(questions, false);
}

export function mount(root: HTMLElement): void {
  const topics = root.querySelectorAll<HTMLButtonElement>('[data-topic]');
  const panels = root.querySelectorAll<HTMLElement>('[data-quiz]');
  panels.forEach(mountTopic);
  topics.forEach((topic) => {
    topic.addEventListener('click', () => {
      topics.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(button === topic));
        panels[i].hidden = button !== topic;
      });
    });
  });
  root.hidden = false;
}
