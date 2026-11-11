import EntityDeleteValidation from '../../business-rules/entity-delete-validation';

const ValidateDeleteBookmakerHandler = {
  // Delegates bookmaker delete validation to the business rule
  async validate(id: string): Promise<void> {
    await EntityDeleteValidation.validateBookmakerDelete(id);
  },
};

export default ValidateDeleteBookmakerHandler;
