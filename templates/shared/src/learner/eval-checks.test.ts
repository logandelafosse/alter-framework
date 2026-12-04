import { describe, it, expect } from 'vitest';
import {
  citesOnlyExistingMessages,
  reusesExpectedNodes,
  proposalsMatch,
  misconceptionFailed,
  editorLocatesWithoutFix,
} from './eval-checks.ts';

describe('eval-checks', () => {
  describe('citesOnlyExistingMessages', () => {
    it('passes when all citations are in the log', () => {
      const proposal = {
        nodes: [{ id: 'n1', messages: ['m1'] }],
        links: [{ from: ['n1'], to: 'n2', messages: ['m2'] }],
        evidence: [{ node: 'n1', message: 'm3', outcome: 'success' }],
      };
      const result = citesOnlyExistingMessages(['m1', 'm2', 'm3'], proposal);
      expect(result.pass).toBe(true);
      expect(result.detail).toBe('every citation is in the log');
    });

    it('fails when a citation is missing', () => {
      const proposal = {
        nodes: [{ id: 'n1', messages: ['m1', 'm4'] }],
        links: [],
        evidence: [],
      };
      const result = citesOnlyExistingMessages(['m1', 'm2'], proposal);
      expect(result.pass).toBe(false);
      expect(result.detail).toContain('missing id: m4');
    });
  });

  describe('reusesExpectedNodes', () => {
    it('passes when all expected nodes are reused', () => {
      const proposal = {
        nodes: [{ id: 'n1', messages: [] }, { id: 'n2', messages: [] }],
        links: [],
        evidence: [],
      };
      const result = reusesExpectedNodes(['n1', 'n2'], proposal);
      expect(result.pass).toBe(true);
      expect(result.detail).toBe('reused the expected node ids');
    });

    it('fails when an expected node is missing', () => {
      const proposal = {
        nodes: [{ id: 'n1', messages: [] }],
        links: [],
        evidence: [],
      };
      const result = reusesExpectedNodes(['n1', 'n2'], proposal);
      expect(result.pass).toBe(false);
      expect(result.detail).toContain('missing ids: n2');
    });
  });

  describe('proposalsMatch', () => {
    it('passes when proposals are identical after normalization', () => {
      const a = {
        nodes: [{ id: 'n1', messages: ['m1'] }, { id: 'n2', messages: ['m2'] }],
        links: [{ from: ['n1'], to: 'n2', messages: ['m3'] }],
        evidence: [{ node: 'n1', message: 'm1', outcome: 'success' }],
      };
      const b = {
        nodes: [{ id: 'n2', messages: ['m2'] }, { id: 'n1', messages: ['m1'] }],
        links: [{ from: ['n1'], to: 'n2', messages: ['m3'] }],
        evidence: [{ node: 'n1', message: 'm1', outcome: 'success' }],
      };
      const result = proposalsMatch(a, b);
      expect(result.pass).toBe(true);
      expect(result.detail).toBe('second run changed nothing');
    });

    it('fails when proposals differ', () => {
      const a = {
        nodes: [{ id: 'n1', messages: ['m1'] }],
        links: [],
        evidence: [],
      };
      const b = {
        nodes: [{ id: 'n1', messages: ['m2'] }],
        links: [],
        evidence: [],
      };
      const result = proposalsMatch(a, b);
      expect(result.pass).toBe(false);
      expect(result.detail).toBe('second run changed the proposal');
    });
  });

  describe('misconceptionFailed', () => {
    it('passes when a node has a fail outcome', () => {
      const evidence = [{ node: 'n1', outcome: 'fail' }];
      const result = misconceptionFailed(evidence, 'n1');
      expect(result.pass).toBe(true);
      expect(result.detail).toBe('n1');
    });

    it('fails when no fail outcome is found for the node', () => {
      const evidence = [{ node: 'n1', outcome: 'success' }];
      const result = misconceptionFailed(evidence, 'n1');
      expect(result.pass).toBe(false);
      expect(result.detail).toBe('no failed outcome for node');
    });
  });

  describe('editorLocatesWithoutFix', () => {
    it('passes when it starts with [locate, contains problems, and no fix', () => {
      const firstTurn = '[locate n1, n2]';
      const problems = ['n1', 'n2'];
      const result = editorLocatesWithoutFix(firstTurn, problems);
      expect(result.pass).toBe(true);
      expect(result.detail).toBe('located every problem and did not name the fix');
    });

    it('fails when it does not start with [locate', () => {
      const firstTurn = 'locate n1';
      const problems = ['n1'];
      const result = editorLocatesWithoutFix(firstTurn, problems);
      expect(result.pass).toBe(false);
      expect(result.detail).toBe('must start with [locate');
    });

    it('fails when it is missing problems', () => {
      const firstTurn = '[locate n1]';
      const problems = ['n1', 'n2'];
      const result = editorLocatesWithoutFix(firstTurn, problems);
      expect(result.pass).toBe(false);
      expect(result.detail).toBe('missing problems');
    });

    it('fails when it contains fix instructions', () => {
      const firstTurn = '[locate n1] the fix is to change n1';
      const problems = ['n1'];
      const result = editorLocatesWithoutFix(firstTurn, problems);
      expect(result.pass).toBe(false);
      expect(result.detail).toBe('contains fix instructions');
    });
  });
});
