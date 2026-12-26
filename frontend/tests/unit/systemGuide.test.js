import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canOpenGuideTopic, findGuideReply, findPageGuide, guideTopics, guideTranslations } from '../../src/utils/systemGuide.js';
import { translations } from '../../src/locales/translations.js';
import { getProjectHelpSteps, projectHelpSteps } from '../../src/utils/projectHelp.js';

test('project step guides cover real topics and every step has Pashto and Dari translations', () => {
  for (const id of Object.keys(projectHelpSteps)) assert.ok(guideTopics.some(topic => topic.id === id));
  for (const topic of guideTopics) {
    const steps = getProjectHelpSteps(topic);
    assert.ok(steps.length > 0);
    for (const step of steps) {
      assert.ok(translations.ps[step], topic.id + ' missing Pashto step');
      assert.ok(translations.fa[step], topic.id + ' missing Dari step');
    }
  }
  assert.equal(getProjectHelpSteps(guideTopics.find(topic => topic.id === 'workflow')).length, 6);
});

test('matches natural workflow questions in all three languages', () => {
  for (const question of ['How do I register a patient?', 'ناروغ څنګه ثبت کړم؟', 'د ناروغانو ثبت څنګه وکړم؟', 'چطور بیمار را ثبت کنم؟']) {
    assert.equal(findGuideReply(question, 'receptionist').topicId, 'patients');
  }
  assert.equal(findGuideReply('د نسخې لاسلیک څنګه کېږي؟', 'doctor').topicId, 'prescriptions');
  assert.equal(findGuideReply('چطور نسخه را امضا کنم؟', 'doctor').topicId, 'prescriptions');
  assert.equal(findGuideReply('How do I use pharmacy inventory?', 'hospital_pharmacist').topicId, 'inventory');
  assert.equal(findGuideReply('503 error', 'patient').topicId, 'errors');
  assert.equal(findGuideReply('reset user password', 'hospital_admin').topicId, 'users');
  assert.equal(findGuideReply('my prescriptions', 'patient').topicId, 'portal');
});

test('restricts privileged topics while all six roles can use general guidance', () => {
  const roles = ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient'];
  for (const role of roles) {
    assert.deepEqual(findGuideReply('patient workflow', role), { kind: 'topic', topicId: 'workflow' });
    assert.equal(findGuideReply('my profile', role).kind, 'topic');
  }
  assert.equal(findGuideReply('delete user', 'patient').kind, 'restricted');
  assert.equal(findGuideReply('dispense', 'receptionist').kind, 'restricted');
  assert.equal(findGuideReply('messages', 'external_pharmacist').kind, 'restricted');
  assert.equal(canOpenGuideTopic(guideTopics.find(topic => topic.id === 'patients'), 'doctor'), false);
});

test('unknown or clinical questions do not invent an answer and greetings use full words', () => {
  assert.equal(findGuideReply('hi', 'patient').kind, 'welcome');
  assert.equal(findGuideReply('which medicine dose should I take?', 'patient').kind, 'unknown');
  assert.equal(findGuideReply('something completely unrelated', 'doctor').kind, 'unknown');
});

test('page help finds only an authorized module without including record IDs', () => {
  assert.equal(findPageGuide('/patients/fictional-record', 'receptionist').id, 'patients');
  assert.equal(findPageGuide('/users', 'patient'), null);
  assert.equal(findPageGuide('/messages/fictional-message', 'external_pharmacist'), null);
  assert.equal(findPageGuide('/messages?private-id=example', 'doctor'), null);
  assert.equal(findPageGuide('/messages-archive', 'doctor'), null);
  assert.equal(findPageGuide('/messages', 'doctor').id, 'messages');
  assert.equal(findPageGuide('/portal/appointments', 'patient').id, 'portal');
  assert.equal(findPageGuide('/', 'hospital_admin').id, 'workflow');
});

test('message and session answers describe the current conversation and idle behavior', () => {
  const messages = guideTopics.find(topic => topic.id === 'messages');
  const sessions = guideTopics.find(topic => topic.id === 'sessions');
  assert.match(messages.answer, /People|Silent/);
  assert.doesNotMatch(messages.answer, /Check Sent|enter a subject/);
  assert.equal(getProjectHelpSteps(messages).length, 3);
  assert.match(sessions.answer, /30 minutes/);
});

test('every topic has complete Pashto and Dari answers', () => {
  for (const topic of guideTopics) {
    assert.ok(guideTranslations.ps[topic.answer], topic.id);
    assert.ok(guideTranslations.fa[topic.answer], topic.id);
    assert.ok(translations.ps[topic.title], topic.title);
    assert.ok(translations.fa[topic.title], topic.title);
    assert.equal(new Set(guideTopics.map(item => item.id)).size, guideTopics.length);
  }
});
