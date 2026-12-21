'use client';

import { HiPaperAirplane } from 'react-icons/hi2';
import MessageInput from "./MessageInput";
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form';

interface FormProps {
  /** Resolves to false when the message was not sent: the text is kept. */
  onSend: (text: string) => Promise<boolean>;
}

const Form: React.FC<FormProps> = ({ onSend }) => {
  const { register, handleSubmit, reset, setFocus, formState: { errors, isSubmitting } } = useForm<FieldValues>({
    defaultValues: { message: '' }
  });

  const onSubmit: SubmitHandler<FieldValues> = async ({ message }) => {
    const text = message.trim();
    if (text && await onSend(text)) {
      reset();
      setFocus('message');
    }
  };

  return (
    <div
      className="
        py-4
        px-4
        bg-white
        border-t
        flex
        items-center
        gap-2
        lg:gap-4
        w-full
      "
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex items-center gap-2 lg:gap-4 w-full"
      >
        <MessageInput
          id="message"
          register={register}
          errors={errors}
          required
          placeholder="Write a message"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={isSubmitting}
          className="
            rounded-full
            p-2
            bg-sky-500
            cursor-pointer
            hover:bg-sky-600
            transition
          "
        >
          <HiPaperAirplane
            size={18}
            className="text-white"
          />
        </button>
      </form>
    </div>
  );
}

export default Form;
