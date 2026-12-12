import { parseTicketCount } from '../../src/modules/customer/booking.service';
import { ApiError } from '../../src/common/errors';

describe('parseTicketCount', () => {
  it.each([1, 2, 6])('accepts %i tickets', (tickets) => {
    expect(parseTicketCount(tickets)).toBe(tickets);
  });

  it.each([0, -1, 1.5, '2', null, undefined, NaN])('rejects invalid value %p', (value) => {
    expect(() => parseTicketCount(value)).toThrow(ApiError);
    try {
      parseTicketCount(value);
    } catch (error) {
      expect((error as ApiError).code).toBe('INVALID_TICKET_COUNT');
      expect((error as ApiError).status).toBe(400);
    }
  });

  it('rejects more than six tickets per booking', () => {
    expect(() => parseTicketCount(7)).toThrow('at most 6 tickets');
  });
});
